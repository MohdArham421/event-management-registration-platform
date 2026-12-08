import crypto from 'crypto';
import QRCode from 'qrcode';
import Event from '../models/Event.js';
import Organization from '../models/Organization.js';
import Registration from '../models/Registration.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { validateDynamicFormSubmission } from '../utils/formValidator.js';
import { sendRegistrationConfirmationEmail } from '../utils/mailer.js';

function getRegistrationAvailability(event) {
  if (event.isTakenDown) {
    return { isOpen: false, reason: 'This event has been removed by platform moderators.' };
  }
  if (event.status === 'closed') {
    return { isOpen: false, reason: 'Registrations have been closed by the organizer.' };
  }
  if (event.status === 'cancelled') {
    return { isOpen: false, reason: 'This event has been cancelled.' };
  }
  if (event.status !== 'published') {
    return { isOpen: false, reason: 'This event is not currently accepting registrations.' };
  }

  const now = new Date();
  if (event.registrationStartDate && now < new Date(event.registrationStartDate)) {
    return {
      isOpen: false,
      reason: `Registrations open on ${new Date(event.registrationStartDate).toLocaleDateString()}.`,
    };
  }
  if (event.registrationEndDate && now > new Date(event.registrationEndDate)) {
    return { isOpen: false, reason: 'Registration deadline has passed.' };
  }

  const remainingOverall = Math.max(0, event.maxCapacity - event.totalRegistered);
  const hasOpenCategory = event.ticketCategories.some((c) => c.registeredCount < c.quantity);
  if (remainingOverall <= 0 || !hasOpenCategory) {
    return { isOpen: false, reason: 'All seats for this event are sold out.' };
  }

  return { isOpen: true, reason: null };
}

function extractParticipantSummary(formFields, responses, body) {
  let name = body.participantName || '';
  let email = body.participantEmail || '';
  let phone = body.participantPhone || '';

  for (const r of responses) {
    const labelLower = r.label.toLowerCase();
    if (!email && (r.type === 'email' || labelLower.includes('email'))) {
      email = String(r.value || '');
    }
    if (!phone && (r.type === 'phone' || labelLower.includes('phone') || labelLower.includes('mobile'))) {
      phone = String(r.value || '');
    }
    if (!name && (labelLower.includes('name') || r.fieldId === 'field-full-name')) {
      name = String(r.value || '');
    }
  }

  return {
    participantName: name.trim() || 'Participant',
    participantEmail: email.trim().toLowerCase(),
    participantPhone: phone.trim(),
  };
}

export const listPublicEvents = asyncHandler(async (_req, res) => {
  const events = await Event.find({ status: 'published', isTakenDown: false })
    .select(
      'title slug description category date startTime endTime mode venue bannerUrl logoUrl maxCapacity totalRegistered ticketCategories registrationEndDate organizationId'
    )
    .populate('organizationId', 'name logoUrl isActive')
    .sort({ date: 1 })
    .limit(24)
    .lean();

  const visible = events.filter((e) => e.organizationId?.isActive !== false);
  res.json({ success: true, events: visible });
});

export const getPublicEventBySlug = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!event || event.status === 'draft' || event.isTakenDown) {
    throw new AppError('Event not found or not published yet.', 404);
  }

  const organization = await Organization.findById(event.organizationId)
    .select('name logoUrl description email phone isActive')
    .lean();

  if (!organization || !organization.isActive) {
    throw new AppError('This event is currently unavailable.', 404);
  }

  const availability = getRegistrationAvailability(event);
  const remainingOverall = Math.max(0, event.maxCapacity - event.totalRegistered);

  res.json({
    success: true,
    event: {
      ...event,
      remainingSeats: remainingOverall,
      ticketCategories: event.ticketCategories.map((c) => ({
        _id: c._id,
        name: c.name,
        description: c.description,
        quantity: c.quantity,
        registeredCount: c.registeredCount,
        remaining: Math.max(0, c.quantity - c.registeredCount),
      })),
    },
    organization,
    availability,
  });
});

export const uploadPublicAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach a valid file.', 400);
  }
  res.status(201).json({
    success: true,
    url: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname,
  });
});

export const registerForEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug.toLowerCase() });
  if (!event || event.status === 'draft' || event.isTakenDown) {
    throw new AppError('Event not found or not open for registration.', 404);
  }

  const organization = await Organization.findById(event.organizationId).lean();
  if (!organization || !organization.isActive) {
    throw new AppError('This event is currently unavailable.', 404);
  }

  const availability = getRegistrationAvailability(event);
  if (!availability.isOpen) {
    throw new AppError(availability.reason, 400);
  }

  const { ticketCategoryId, responses: submittedValues = {} } = req.body;
  if (!ticketCategoryId) {
    throw new AppError('Please select a ticket category.', 400);
  }

  const selectedCategory = event.ticketCategories.id(ticketCategoryId);
  if (!selectedCategory) {
    throw new AppError('Selected ticket category does not exist.', 400);
  }

  const validation = validateDynamicFormSubmission(event.formFields, submittedValues);
  if (!validation.isValid) {
    throw new AppError('Please fix the highlighted form errors.', 400, validation.errors);
  }

  const summary = extractParticipantSummary(event.formFields, validation.normalizedResponses, req.body);
  if (!summary.participantEmail) {
    throw new AppError('A valid email address is required to complete registration.', 400);
  }

  const existingDuplicate = await Registration.exists({
    eventId: event._id,
    participantEmail: summary.participantEmail,
  });
  if (existingDuplicate) {
    throw new AppError('This email address is already registered for this event.', 409);
  }

  // Atomic capacity check & increment to prevent overbooking under concurrent requests
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: 'published',
      isTakenDown: false,
      totalRegistered: { $lt: event.maxCapacity },
      ticketCategories: {
        $elemMatch: {
          _id: selectedCategory._id,
          registeredCount: { $lt: selectedCategory.quantity },
        },
      },
    },
    {
      $inc: {
        totalRegistered: 1,
        'ticketCategories.$.registeredCount': 1,
      },
    },
    { new: true }
  );

  if (!updatedEvent) {
    throw new AppError('Sorry, no seats remain in this ticket category.', 409);
  }

  const registrationId = `REG-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  let registration;
  try {
    registration = await Registration.create({
      registrationId,
      eventId: event._id,
      organizationId: event.organizationId,
      ticketCategoryId: selectedCategory._id,
      ticketCategoryName: selectedCategory.name,
      participantName: summary.participantName,
      participantEmail: summary.participantEmail,
      participantPhone: summary.participantPhone,
      responses: validation.normalizedResponses,
    });
  } catch (err) {
    // Roll back seat increment if registration insert fails (e.g., concurrent duplicate email)
    await Event.updateOne(
      { _id: event._id, 'ticketCategories._id': selectedCategory._id },
      {
        $inc: {
          totalRegistered: -1,
          'ticketCategories.$.registeredCount': -1,
        },
      }
    );
    throw err;
  }

  const qrPayload = JSON.stringify({
    registrationId: registration.registrationId,
    eventSlug: event.slug,
    participantEmail: registration.participantEmail,
    ticket: registration.ticketCategoryName,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, { width: 240, margin: 1 });

  await sendRegistrationConfirmationEmail({
    to: registration.participantEmail,
    participantName: registration.participantName,
    eventTitle: event.title,
    eventDate: event.date,
    startTime: event.startTime,
    venue: event.venue,
    ticketCategoryName: registration.ticketCategoryName,
    registrationId: registration.registrationId,
    organizationName: organization.name,
  });

  res.status(201).json({
    success: true,
    registration: {
      registrationId: registration.registrationId,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      ticketCategoryName: registration.ticketCategoryName,
      createdAt: registration.createdAt,
      qrCodeDataUrl,
    },
    event: {
      title: event.title,
      slug: event.slug,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      mode: event.mode,
      organizationName: organization.name,
    },
  });
});

export const getPublicTicket = asyncHandler(async (req, res) => {
  const registration = await Registration.findOne({ registrationId: req.params.registrationId }).lean();
  if (!registration) {
    throw new AppError('Ticket not found.', 404);
  }

  const [event, organization] = await Promise.all([
    Event.findById(registration.eventId).select('title slug date startTime endTime venue mode').lean(),
    Organization.findById(registration.organizationId).select('name logoUrl').lean(),
  ]);

  if (!event) {
    throw new AppError('Associated event not found.', 404);
  }

  const qrPayload = JSON.stringify({
    registrationId: registration.registrationId,
    eventSlug: event.slug,
    participantEmail: registration.participantEmail,
    ticket: registration.ticketCategoryName,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, { width: 240, margin: 1 });

  res.json({
    success: true,
    registration: {
      registrationId: registration.registrationId,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      ticketCategoryName: registration.ticketCategoryName,
      createdAt: registration.createdAt,
      checkedIn: registration.checkedIn,
      qrCodeDataUrl,
    },
    event: {
      ...event,
      organizationName: organization?.name || 'Organizer',
      organizationLogo: organization?.logoUrl || '',
    },
  });
});

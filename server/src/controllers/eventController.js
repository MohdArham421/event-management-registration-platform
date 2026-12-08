import { z } from 'zod';
import Event, { createDefaultFormFields, createDefaultLandingPage } from '../models/Event.js';
import Registration from '../models/Registration.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { generateUniqueEventSlug } from '../utils/slugify.js';
import { buildParticipantsCsv } from '../utils/csvExport.js';

const ticketInputSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1, 'Ticket category name is required').max(80),
  description: z.string().trim().max(250).optional().default(''),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
});

const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
  slug: z.string().trim().optional(),
  description: z.string().trim().min(10, 'Event description must be at least 10 characters').max(4000),
  category: z.string().trim().min(2, 'Category is required').max(60),
  date: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Valid event date is required'),
  startTime: z.string().trim().min(1, 'Start time is required'),
  endTime: z.string().trim().min(1, 'End time is required'),
  mode: z.enum(['online', 'offline', 'hybrid']).default('offline'),
  venue: z.string().trim().min(2, 'Venue or meeting link is required').max(300),
  organizerName: z.string().trim().min(2, 'Organizer details are required').max(120),
  contactEmail: z.string().trim().email('Valid contact email is required'),
  contactPhone: z.string().trim().optional().default(''),
  bannerUrl: z.string().trim().optional().default(''),
  logoUrl: z.string().trim().optional().default(''),
  galleryImages: z.array(z.string().trim()).optional().default([]),
  promoVideoUrl: z.string().trim().optional().default(''),
  registrationStartDate: z.string().optional(),
  registrationEndDate: z.string().optional(),
  maxCapacity: z.coerce.number().int().min(1).optional(),
  ticketCategories: z.array(ticketInputSchema).optional(),
});

async function getOwnedEvent(eventId, orgId) {
  const event = await Event.findOne({ _id: eventId, organizationId: orgId });
  if (!event) {
    throw new AppError('Event not found or you do not have permission to access it.', 404);
  }
  return event;
}

export const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organizationId: req.orgId })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, events });
});

export const createEvent = asyncHandler(async (req, res) => {
  const parsed = createEventSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(parsed.error.errors[0].message, 400, parsed.error.errors);
  }

  const data = parsed.data;
  const eventDate = new Date(data.date);
  const regStart = data.registrationStartDate ? new Date(data.registrationStartDate) : new Date();
  const regEnd = data.registrationEndDate ? new Date(data.registrationEndDate) : eventDate;

  if (regEnd < regStart) {
    throw new AppError('Registration end date must be after registration start date.', 400);
  }

  const ticketCategories =
    data.ticketCategories && data.ticketCategories.length > 0
      ? data.ticketCategories.map((t) => ({
          name: t.name,
          description: t.description || '',
          quantity: t.quantity,
          registeredCount: 0,
        }))
      : [{ name: 'General Pass', description: 'Standard free admission', quantity: 100, registeredCount: 0 }];

  const totalTicketQty = ticketCategories.reduce((sum, t) => sum + t.quantity, 0);
  const maxCapacity = data.maxCapacity || totalTicketQty;

  const slug = await generateUniqueEventSlug(data.slug || data.title);

  const event = await Event.create({
    organizationId: req.orgId,
    title: data.title,
    slug,
    description: data.description,
    category: data.category,
    date: eventDate,
    startTime: data.startTime,
    endTime: data.endTime,
    mode: data.mode,
    venue: data.venue,
    organizerName: data.organizerName,
    contactEmail: data.contactEmail,
    contactPhone: data.contactPhone,
    bannerUrl: data.bannerUrl,
    logoUrl: data.logoUrl,
    galleryImages: data.galleryImages,
    promoVideoUrl: data.promoVideoUrl,
    registrationStartDate: regStart,
    registrationEndDate: regEnd,
    maxCapacity,
    ticketCategories,
    landingPage: createDefaultLandingPage({
      title: data.title,
      description: data.description,
      startTime: data.startTime,
      venue: data.venue,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      bannerUrl: data.bannerUrl,
    }),
    formFields: createDefaultFormFields(),
  });

  res.status(201).json({ success: true, event });
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  const dailyCounts = await Registration.aggregate([
    { $match: { eventId: event._id } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const remainingSeats = Math.max(0, event.maxCapacity - event.totalRegistered);

  res.json({
    success: true,
    event,
    stats: {
      totalRegistrations: event.totalRegistered,
      maxCapacity: event.maxCapacity,
      remainingSeats,
      byCategory: event.ticketCategories.map((cat) => ({
        _id: cat._id,
        name: cat.name,
        quantity: cat.quantity,
        registeredCount: cat.registeredCount,
        remaining: Math.max(0, cat.quantity - cat.registeredCount),
      })),
      registrationsOverTime: dailyCounts.map((d) => ({ date: d._id, count: d.count })),
    },
  });
});

export const updateEventDetails = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  const allowedFields = [
    'title',
    'description',
    'category',
    'date',
    'startTime',
    'endTime',
    'mode',
    'venue',
    'organizerName',
    'contactEmail',
    'contactPhone',
    'bannerUrl',
    'logoUrl',
    'galleryImages',
    'promoVideoUrl',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      event[field] = field === 'date' ? new Date(req.body[field]) : req.body[field];
    }
  }

  if (req.body.slug && req.body.slug.trim() !== event.slug) {
    event.slug = await generateUniqueEventSlug(req.body.slug, event._id);
  }

  await event.save();
  res.json({ success: true, event });
});

export const updateLandingPage = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  const { template, theme, heroHeadline, heroSubtitle, highlights, customBannerUrl, sections } = req.body;

  if (template && ['modern', 'classic'].includes(template)) {
    event.landingPage.template = template;
  }
  if (theme && typeof theme === 'object') {
    event.landingPage.theme = {
      ...event.landingPage.theme.toObject?.() ?? event.landingPage.theme,
      ...theme,
    };
  }
  if (heroHeadline !== undefined) event.landingPage.heroHeadline = heroHeadline;
  if (heroSubtitle !== undefined) event.landingPage.heroSubtitle = heroSubtitle;
  if (Array.isArray(highlights)) event.landingPage.highlights = highlights;
  if (customBannerUrl !== undefined) event.landingPage.customBannerUrl = customBannerUrl;
  if (Array.isArray(sections)) {
    event.landingPage.sections = sections;
  }

  event.markModified('landingPage');
  await event.save();

  res.json({ success: true, event });
});

export const updateFormFields = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  if (!Array.isArray(req.body.formFields)) {
    throw new AppError('formFields must be an array.', 400);
  }

  event.formFields = req.body.formFields;
  await event.save();

  res.json({ success: true, event });
});

export const updateTicketCategories = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  const { ticketCategories, maxCapacity, registrationStartDate, registrationEndDate } = req.body;

  if (registrationStartDate) event.registrationStartDate = new Date(registrationStartDate);
  if (registrationEndDate) event.registrationEndDate = new Date(registrationEndDate);
  if (event.registrationEndDate < event.registrationStartDate) {
    throw new AppError('Registration end date must be after start date.', 400);
  }

  if (Array.isArray(ticketCategories)) {
    if (ticketCategories.length === 0) {
      throw new AppError('At least one ticket category is required.', 400);
    }

    const existingMap = new Map(event.ticketCategories.map((c) => [c._id.toString(), c]));
    const updatedList = [];

    for (const item of ticketCategories) {
      const qty = Number(item.quantity);
      if (!item.name || Number.isNaN(qty) || qty < 1) {
        throw new AppError('Each ticket category requires a valid name and quantity >= 1.', 400);
      }

      const prev = item._id ? existingMap.get(String(item._id)) : null;
      const registeredCount = prev ? prev.registeredCount : 0;

      if (qty < registeredCount) {
        throw new AppError(
          `Cannot reduce "${item.name}" capacity below existing registrations (${registeredCount}).`,
          400
        );
      }

      updatedList.push({
        ...(prev ? { _id: prev._id } : {}),
        name: item.name.trim(),
        description: item.description ? item.description.trim() : '',
        quantity: qty,
        registeredCount,
      });
    }

    // Prevent deleting a ticket category that already has registrations
    const keptIds = new Set(updatedList.filter((i) => i._id).map((i) => i._id.toString()));
    for (const prev of event.ticketCategories) {
      if (!keptIds.has(prev._id.toString()) && prev.registeredCount > 0) {
        throw new AppError(
          `Cannot remove ticket category "${prev.name}" because ${prev.registeredCount} participant(s) are already registered under it.`,
          400
        );
      }
    }

    event.ticketCategories = updatedList;
  }

  if (maxCapacity !== undefined) {
    const cap = Number(maxCapacity);
    if (Number.isNaN(cap) || cap < event.totalRegistered) {
      throw new AppError(
        `Maximum event capacity cannot be less than current registrations (${event.totalRegistered}).`,
        400
      );
    }
    event.maxCapacity = cap;
  }

  await event.save();
  res.json({ success: true, event });
});

export const updateEventStatus = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);
  const { status } = req.body;

  if (!['draft', 'published', 'closed', 'cancelled'].includes(status)) {
    throw new AppError('Invalid event status.', 400);
  }

  if (status === 'published' && event.isTakenDown) {
    throw new AppError('This event was taken down by the platform admin and cannot be published.', 403);
  }

  if (status === 'published' && event.ticketCategories.length === 0) {
    throw new AppError('Add at least one ticket category before publishing.', 400);
  }

  event.status = status;
  await event.save();
  res.json({ success: true, event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);

  await Registration.deleteMany({ eventId: event._id, organizationId: req.orgId });
  await event.deleteOne();

  res.json({ success: true, message: 'Event and associated registrations deleted.' });
});

export const listEventRegistrations = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);
  const { q, ticketCategoryId, startDate, endDate } = req.query;

  const filter = { eventId: event._id, organizationId: req.orgId };

  if (ticketCategoryId && ticketCategoryId !== 'all') {
    filter.ticketCategoryId = ticketCategoryId;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
      { registrationId: regex },
    ];
  }

  const registrations = await Registration.find(filter).sort({ createdAt: -1 }).lean();

  res.json({ success: true, registrations });
});

export const toggleCheckIn = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);
  const registration = await Registration.findOne({
    _id: req.params.registrationId,
    eventId: event._id,
    organizationId: req.orgId,
  });

  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  registration.checkedIn = !registration.checkedIn;
  registration.checkedInAt = registration.checkedIn ? new Date() : null;
  await registration.save();

  res.json({ success: true, registration });
});

export const exportEventParticipantsCsv = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.id, req.orgId);
  const registrations = await Registration.find({
    eventId: event._id,
    organizationId: req.orgId,
  })
    .sort({ createdAt: -1 })
    .lean();

  const csvContent = buildParticipantsCsv(registrations, event.formFields || []);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
  res.send(csvContent);
});


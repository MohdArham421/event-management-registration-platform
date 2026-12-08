import env from '../config/env.js';
import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { signAdminToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  if (email.trim().toLowerCase() !== env.adminEmail.toLowerCase() || password !== env.adminPassword) {
    throw new AppError('Invalid administrator credentials.', 401);
  }

  const token = signAdminToken(env.adminEmail);
  res.json({
    success: true,
    token,
    admin: { email: env.adminEmail },
  });
});

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [organizations, events, totalRegistrations] = await Promise.all([
    Organization.find().sort({ createdAt: -1 }).lean(),
    Event.find()
      .populate('organizationId', 'name email isActive')
      .select('title slug category date status totalRegistered maxCapacity isTakenDown takenDownReason organizationId createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    Registration.countDocuments(),
  ]);

  const eventCountsByOrg = new Map();
  for (const ev of events) {
    const orgId = ev.organizationId?._id?.toString();
    if (orgId) {
      eventCountsByOrg.set(orgId, (eventCountsByOrg.get(orgId) || 0) + 1);
    }
  }

  res.json({
    success: true,
    stats: {
      totalOrganizations: organizations.length,
      activeOrganizations: organizations.filter((o) => o.isActive).length,
      totalEvents: events.length,
      publishedEvents: events.filter((e) => e.status === 'published' && !e.isTakenDown).length,
      totalRegistrations,
    },
    organizations: organizations.map((o) => ({
      ...o,
      eventCount: eventCountsByOrg.get(o._id.toString()) || 0,
    })),
    events,
  });
});

export const toggleOrganizationActive = asyncHandler(async (req, res) => {
  const org = await Organization.findById(req.params.orgId);
  if (!org) {
    throw new AppError('Organization not found.', 404);
  }

  org.isActive = !org.isActive;
  await org.save();

  res.json({ success: true, organization: org.toPublicJSON() });
});

export const toggleEventTakeDown = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) {
    throw new AppError('Event not found.', 404);
  }

  event.isTakenDown = !event.isTakenDown;
  event.takenDownReason = event.isTakenDown
    ? req.body.reason || 'Taken down by platform administrator.'
    : '';
  await event.save();

  res.json({ success: true, event });
});


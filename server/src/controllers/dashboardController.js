import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getOrganizationDashboard = asyncHandler(async (req, res) => {
  const orgId = req.orgId;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [allEvents, recentRegistrations, totalRegistrations] = await Promise.all([
    Event.find({ organizationId: orgId })
      .select(
        'title slug category date startTime endTime mode venue status totalRegistered maxCapacity bannerUrl logoUrl ticketCategories isTakenDown createdAt'
      )
      .sort({ date: 1 })
      .lean(),
    Registration.find({ organizationId: orgId })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('eventId', 'title slug date')
      .lean(),
    Registration.countDocuments({ organizationId: orgId }),
  ]);

  const activeEventsCount = allEvents.filter((ev) => ev.status === 'published' && !ev.isTakenDown).length;
  const upcomingEvents = allEvents.filter((ev) => new Date(ev.date) >= startOfToday);
  const pastEvents = allEvents
    .filter((ev) => new Date(ev.date) < startOfToday)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({
    success: true,
    stats: {
      totalEvents: allEvents.length,
      activeEvents: activeEventsCount,
      totalRegistrations,
    },
    upcomingEvents,
    pastEvents,
    recentRegistrations: recentRegistrations.map((reg) => ({
      _id: reg._id,
      registrationId: reg.registrationId,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      ticketCategoryName: reg.ticketCategoryName,
      createdAt: reg.createdAt,
      event: reg.eventId
        ? { _id: reg.eventId._id, title: reg.eventId.title, slug: reg.eventId.slug }
        : null,
    })),
  });
});


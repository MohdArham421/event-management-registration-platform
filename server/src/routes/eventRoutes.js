import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  exportEventParticipantsCsv,
  getEvent,
  listEventRegistrations,
  listEvents,
  toggleCheckIn,
  updateEventDetails,
  updateEventStatus,
  updateFormFields,
  updateLandingPage,
  updateTicketCategories,
} from '../controllers/eventController.js';
import { verifyOrgToken } from '../middleware/auth.js';

const router = Router();

router.use(verifyOrgToken);

router.get('/', listEvents);
router.post('/', createEvent);
router.get('/:id', getEvent);
router.patch('/:id/details', updateEventDetails);
router.patch('/:id/landing', updateLandingPage);
router.patch('/:id/form', updateFormFields);
router.patch('/:id/tickets', updateTicketCategories);
router.patch('/:id/status', updateEventStatus);
router.delete('/:id', deleteEvent);

router.get('/:id/registrations', listEventRegistrations);
router.patch('/:id/registrations/:registrationId/checkin', toggleCheckIn);
router.get('/:id/registrations/export', exportEventParticipantsCsv);

export default router;


import { Router } from 'express';
import {
  getPublicEventBySlug,
  getPublicTicket,
  listPublicEvents,
  registerForEvent,
  uploadPublicAttachment,
} from '../controllers/publicController.js';
import { uploadAttachment } from '../middleware/upload.js';

const router = Router();

router.get('/events', listPublicEvents);
router.get('/events/:slug', getPublicEventBySlug);
router.post('/events/:slug/register', registerForEvent);
router.post('/upload', uploadAttachment.single('file'), uploadPublicAttachment);
router.get('/tickets/:registrationId', getPublicTicket);

export default router;


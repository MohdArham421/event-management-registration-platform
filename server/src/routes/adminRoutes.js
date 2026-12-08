import { Router } from 'express';
import {
  getAdminOverview,
  loginAdmin,
  toggleEventTakeDown,
  toggleOrganizationActive,
} from '../controllers/adminController.js';
import { verifyAdminToken } from '../middleware/auth.js';

const router = Router();

router.post('/login', loginAdmin);
router.get('/overview', verifyAdminToken, getAdminOverview);
router.patch('/organizations/:orgId/toggle', verifyAdminToken, toggleOrganizationActive);
router.patch('/events/:eventId/takedown', verifyAdminToken, toggleEventTakeDown);

export default router;


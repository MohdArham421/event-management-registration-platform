import { Router } from 'express';
import { getOrganizationDashboard } from '../controllers/dashboardController.js';
import { verifyOrgToken } from '../middleware/auth.js';

const router = Router();

router.get('/', verifyOrgToken, getOrganizationDashboard);

export default router;


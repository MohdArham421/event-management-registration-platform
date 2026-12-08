import { Router } from 'express';
import {
  getMe,
  loginOrganization,
  registerOrganization,
  updateProfile,
  uploadAsset,
} from '../controllers/authController.js';
import { verifyOrgToken } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

router.post('/register', uploadImage.single('logo'), registerOrganization);
router.post('/login', loginOrganization);
router.get('/me', verifyOrgToken, getMe);
router.patch('/profile', verifyOrgToken, uploadImage.single('logo'), updateProfile);
router.post('/upload', verifyOrgToken, uploadImage.single('file'), uploadAsset);

export default router;


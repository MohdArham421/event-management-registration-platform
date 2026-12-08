import bcrypt from 'bcryptjs';
import { z } from 'zod';
import Organization from '../models/Organization.js';
import { signOrgToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address'),
  phone: z.string().trim().min(7, 'Please provide a valid phone number').max(25),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  description: z.string().trim().max(1000).optional().default(''),
  logoUrl: z.string().trim().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(25).optional(),
  description: z.string().trim().max(1000).optional(),
  logoUrl: z.string().trim().optional(),
});

export const registerOrganization = asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(parsed.error.errors[0].message, 400, parsed.error.errors);
  }

  const { name, email, phone, password, description, logoUrl } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  const existing = await Organization.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An organization with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const uploadedLogo = req.file ? `/uploads/${req.file.filename}` : logoUrl;

  const org = await Organization.create({
    name,
    email: normalizedEmail,
    phone,
    passwordHash,
    description,
    logoUrl: uploadedLogo || '',
  });

  const token = signOrgToken(org._id);
  res.status(201).json({
    success: true,
    token,
    organization: org.toPublicJSON(),
  });
});

export const loginOrganization = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(parsed.error.errors[0].message, 400);
  }

  const { email, password } = parsed.data;
  const org = await Organization.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!org) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!org.isActive) {
    throw new AppError('This organization account has been deactivated.', 403);
  }

  const isMatch = await bcrypt.compare(password, org.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signOrgToken(org._id);
  res.json({
    success: true,
    token,
    organization: org.toPublicJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    organization: req.org.toPublicJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(parsed.error.errors[0].message, 400);
  }

  const updates = { ...parsed.data };
  if (req.file) {
    updates.logoUrl = `/uploads/${req.file.filename}`;
  }

  const updated = await Organization.findByIdAndUpdate(req.orgId, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    organization: updated.toPublicJSON(),
  });
});

export const uploadAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No image file uploaded.', 400);
  }

  res.status(201).json({
    success: true,
    url: `/uploads/${req.file.filename}`,
  });
});


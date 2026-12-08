import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import Organization from '../models/Organization.js';
import { AppError, asyncHandler } from './errorHandler.js';

export function signOrgToken(organizationId) {
  return jwt.sign({ role: 'organization', orgId: organizationId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function signAdminToken(email) {
  return jwt.sign({ role: 'admin', email }, env.jwtSecret, {
    expiresIn: '12h',
  });
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export const verifyOrgToken = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Invalid or expired session token. Please log in again.', 401);
  }

  if (payload.role !== 'organization' || !payload.orgId) {
    throw new AppError('Invalid organization token.', 403);
  }

  const org = await Organization.findById(payload.orgId);
  if (!org) {
    throw new AppError('Organization account not found.', 401);
  }

  if (!org.isActive) {
    throw new AppError('This organization account has been deactivated by the platform administrator.', 403);
  }

  req.org = org;
  req.orgId = org._id;
  next();
});

export const verifyAdminToken = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Admin authentication required.', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Invalid or expired admin session.', 401);
  }

  if (payload.role !== 'admin') {
    throw new AppError('Admin access required.', 403);
  }

  req.admin = { email: payload.email };
  next();
});


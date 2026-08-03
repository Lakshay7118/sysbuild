import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';

export interface AccessTokenPayload {
  userId: string;
  email: string;
  tenantId?: string;
  role?: string;
  permissions?: string[];
  isSuperAdmin: boolean;
}

export interface RefreshTokenPayload {
  userId: string;
  family: string;
  tokenId: string;
}

function normalizeJwtExpiry(value: string | undefined, fallback: string): string | number {
  const raw = (value || fallback).trim().replace(/^["']|["']$/g, '');
  const timespan = raw.match(/^(\d+)([smhd])\b/);
  if (timespan) return `${timespan[1]}${timespan[2]}`;

  const seconds = raw.match(/^\d+\b/);
  if (seconds) return Number(seconds[0]);

  return fallback;
}

export function generateAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: normalizeJwtExpiry(env.JWT_ACCESS_EXPIRY, '15m') as any,
    issuer: 'buildflow-erp',
    audience: 'buildflow-client',
  });
}

export function generateRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: normalizeJwtExpiry(env.JWT_REFRESH_EXPIRY, '7d') as any,
    issuer: 'buildflow-erp',
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: 'buildflow-erp',
    audience: 'buildflow-client',
  }) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: 'buildflow-erp',
  }) as RefreshTokenPayload;
}

export function generateTokenFamily(): string {
  return crypto.randomUUID();
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Parses a duration string like '15m', '7d', '1h' into milliseconds.
 */
export function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 900000; // default 15 minutes

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case 's': return value * 1000;
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'd': return value * 24 * 60 * 60 * 1000;
    default: return 900000;
  }
}

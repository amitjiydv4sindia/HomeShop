import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const DEFAULT_MOBILE_SALT = '48b3aaef2af8f788a4b3acd6fde9770f';
const DEFAULT_MOBILE_HASH = '58e38e3e95df3db1933a77b8e331c08bb967bfd8697824d90587c8b8b35c3f3e';
const DEFAULT_PASSWORD_SALT = '61c5bb3fb3510c9f8f46a08d4abad8b6';
const DEFAULT_PASSWORD_HASH =
  '3fce61f17eec0805fb7bec91527218c2a243f252d06998bf5d3e44a65f001e5200276daf1d3c2c57cf1c8f1083be67b6ab31a4845c44cea35aaf007c16cf963e';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const activeTokens = new Map<string, { expiresAt: number }>();

export function getMaskedAdminMobile(): string {
  const configured = process.env.ADMIN_MOBILE?.trim();
  if (configured && configured.length >= 4) {
    const first = configured.slice(0, 2);
    const last = configured.slice(-2);
    return `${first}${'X'.repeat(Math.max(2, configured.length - 4))}${last}`;
  }
  return '92XXXXXX17';
}

function timingSafeMatch(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function verifyMobile(mobileInput: string): boolean {
  const clean = mobileInput.replace(/\D/g, '');
  const envMobile = process.env.ADMIN_MOBILE?.trim();
  if (envMobile) {
    const cleanEnv = envMobile.replace(/\D/g, '');
    const a = Buffer.from(clean.padEnd(20, '\0'));
    const b = Buffer.from(cleanEnv.padEnd(20, '\0'));
    return clean.length === cleanEnv.length && crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(clean, DEFAULT_MOBILE_SALT, 32).toString('hex');
  return timingSafeMatch(derived, DEFAULT_MOBILE_HASH);
}

function verifyPassword(passwordInput: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    const a = Buffer.from(passwordInput.padEnd(64, '\0'));
    const b = Buffer.from(envPassword.padEnd(64, '\0'));
    return passwordInput.length === envPassword.length && crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(passwordInput, DEFAULT_PASSWORD_SALT, 64).toString('hex');
  return timingSafeMatch(derived, DEFAULT_PASSWORD_HASH);
}

export function authenticateAdmin(options: {
  mobile?: string;
  password?: string;
  useRegisteredMasked?: boolean;
}): { ok: boolean; token?: string; maskedMobile?: string; error?: string } {
  const password = typeof options.password === 'string' ? options.password : '';
  if (!password) {
    return { ok: false, error: 'Please enter the reseller admin password.' };
  }

  if (!options.useRegisteredMasked) {
    const mobile = typeof options.mobile === 'string' ? options.mobile : '';
    if (!mobile.trim()) {
      return { ok: false, error: 'Please enter the registered admin mobile number.' };
    }
    if (!verifyMobile(mobile)) {
      return { ok: false, error: 'Invalid admin mobile number or password.' };
    }
  }

  if (!verifyPassword(password)) {
    return { ok: false, error: 'Invalid admin mobile number or password.' };
  }

  const token = crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, { expiresAt: Date.now() + TOKEN_TTL_MS });
  return { ok: true, token, maskedMobile: getMaskedAdminMobile() };
}

export function isTokenValid(token: string | undefined): boolean {
  if (!token) return false;
  const session = activeTokens.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeTokens.delete(token);
    return false;
  }
  return true;
}

export function revokeToken(token: string | undefined): void {
  if (token) {
    activeTokens.delete(token);
  }
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to the Reseller Admin Panel.' });
    return;
  }
  next();
}

import type { Request, Response } from 'express';
import catchAsync from '../utils/catchAsync.js';
import { AuthService } from '../services/auth/AuthService.js';
import { userRepo, subscriptionRepo } from '../repositories/index.js';
import { clearAuthCookies } from '../middleware/authenticate.js';

const IS_PROD = process.env.NODE_ENV === 'production';
const COOKIE_SAME_SITE = (
  process.env.COOKIE_SAME_SITE || (IS_PROD ? 'strict' : 'lax')
) as 'strict' | 'lax' | 'none';
const COOKIE_DOMAIN = (process.env.COOKIE_DOMAIN || '').trim() || undefined;

function clientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
}

function clientEntropy(req: Request): string | undefined {
  const v = req.headers['x-session-entropy'];
  return Array.isArray(v) ? v[0] : v;
}

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const base = {
    httpOnly: true,
    secure: IS_PROD || COOKIE_SAME_SITE === 'none',
    sameSite: COOKIE_SAME_SITE,
    ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
    path: '/',
  };
  res.cookie('accessToken', accessToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export const authController = {
  register: catchAsync(async (req, res) => {
    try {
      const { email, password, name } = req.body;
      const result = await AuthService.getInstance().register(
        email,
        password,
        name,
        'USER',
        clientIp(req),
        req.headers['user-agent'],
        clientEntropy(req),
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.status(201).json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('[AUTH FAILURE]', error.message, error.stack);
      res.status(400).json({ error: 'AUTH_FAILED', message: error.message });
    }
  }),

  login: catchAsync(async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const cleanEmail = typeof email === 'string' ? email.trim() : '';
      const cleanPassword = typeof password === 'string' ? password.trim() : '';
      if (!cleanEmail || !cleanPassword) {
        res.status(400).json({ error: 'INVALID_INPUT', message: 'Email and password are required' });
        return;
      }
      const result = await AuthService.getInstance().login(
        cleanEmail,
        cleanPassword,
        clientIp(req),
        req.headers['user-agent'],
        clientEntropy(req),
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      const statusCode = (err as any)?.statusCode || 400;
      const code = (err as any)?.code || 'AUTH_FAILED';
      console.error('[AUTH FAILURE]', error.message, error.stack);
      res.status(statusCode).json({ error: code, message: error.message });
    }
  }),

  refresh: catchAsync(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: 'REFRESH_TOKEN_MISSING', message: 'Refresh token not provided' });
      return;
    }
    const result = await AuthService.getInstance().refreshAccessToken(
      refreshToken,
      clientIp(req),
      req.headers['user-agent'],
      clientEntropy(req),
    );
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.json({ expiresAt: result.expiresAt });
  }),

  session: (req: Request, res: Response): void => {
    if (!req.user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: req.user });
  },

  me: catchAsync(async (req, res) => {
    if (!req.user) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'User not authenticated' });
      return;
    }

    const fullUser = await userRepo.findById(req.user.id);
    if (!fullUser) {
      res.status(404).json({ error: 'USER_NOT_FOUND', message: 'User not found' });
      return;
    }

    const subscription = await subscriptionRepo.getByUser(req.user.id);
    const now = Date.now();
    let trialStatus = 'active';
    let remainingDays = 0;
    let remainingHours = 0;
    let trialEndDate: number | undefined = undefined;

    if (fullUser.trialEndDate) {
      trialEndDate = fullUser.trialEndDate;
      if (trialEndDate > now) {
        const diffMs = trialEndDate - now;
        remainingDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
        remainingHours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
        trialStatus = 'active';
      } else if (subscription.plan !== 'FREE' && subscription.status === 'active') {
        trialStatus = 'expired_with_subscription';
      } else {
        trialStatus = 'expired';
      }
    } else {
      trialStatus = 'no_trial';
    }

    res.json({
      user: {
        ...req.user,
        trialStartDate: fullUser.trialStartDate,
        trialEndDate: fullUser.trialEndDate,
      },
      trial: {
        status: trialStatus,
        remainingDays,
        remainingHours,
        trialEndDate,
      },
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd,
      },
    });
  }),

  logout: catchAsync(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      await AuthService.getInstance().logout(refreshToken, req.user?.id, clientIp(req));
    }
    clearAuthCookies(res);
    res.json({ status: 'ok', message: 'Logged out successfully' });
  }),

  config: (_req: Request, res: Response): void => {
    res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '' });
  },

  google: catchAsync(async (req, res) => {
    try {
      const { idToken } = req.body;
      if (!idToken) {
        res.status(400).json({ error: 'MISSING_ID_TOKEN', message: 'idToken is required' });
        return;
      }
      const result = await AuthService.getInstance().googleLogin(
        idToken,
        clientIp(req),
        req.headers['user-agent'],
        clientEntropy(req),
      );
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.json({ user: result.user, expiresAt: result.expiresAt });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('[AUTH FAILURE]', error.message, error.stack);
      res.status(400).json({ error: 'AUTH_FAILED', message: error.message });
    }
  }),
};

export default authController;

import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { DatabaseService } from '../../db/database.js';
import { UserProfile, UserRole } from '../../types/index.js';
import { JWTService, JWTServiceImpl } from './JWTService.js';
import { LockoutService } from './LockoutService.js';
import { computeDeviceHash, computeFingerprintHash } from '../../security/fingerprint.js';

const SESSION_EXPIRY_DAYS = 7;
const SESSION_EXPIRY_MS = SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
const MAX_SESSIONS_PER_USER = 5;

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export class AuthService {
  private static instance: AuthService;
  private db: DatabaseService;
  private jwtService: JWTService;
  private lockoutService: LockoutService;

  private constructor() {
    this.db = DatabaseService.getInstance();
    this.jwtService = new JWTServiceImpl();
    this.lockoutService = LockoutService.getInstance();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public hashPassword(password: string): { hash: string; salt: string } {
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return {
      hash: derivedKey.toString('hex'),
      salt
    };
  }

  private computeFingerprint(ipAddress?: string, userAgent?: string, entropyToken?: string): string {
    return computeFingerprintHash(userAgent, ipAddress, entropyToken);
  }

  private computeDeviceFingerprint(userAgent?: string, entropyToken?: string): string {
    return computeDeviceHash(userAgent, entropyToken);
  }

  public verifyPassword(password: string, hash: string, salt: string): boolean {
    try {
      const derivedKey = crypto.scryptSync(password, salt, 64);
      const hashBuffer = Buffer.from(hash, 'hex');
      const keyBuffer = Buffer.from(derivedKey.toString('hex'), 'hex');
      if (hashBuffer.length !== keyBuffer.length) return false;
      return crypto.timingSafeEqual(hashBuffer, keyBuffer);
    } catch {
      return false;
    }
  }

  public async register(
    email: string,
    password: string,
    name: string,
    role: UserRole = 'USER',
    ipAddress?: string,
    userAgent?: string,
    entropyToken?: string
  ): Promise<{ user: UserProfile; accessToken: string; refreshToken: string; expiresAt: number }> {
    try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.db.getUserByEmail(normalizedEmail);
    if (existing) {
      const error: any = new Error('A user with this email address already exists');
      error.statusCode = 409;
      error.code = 'USER_ALREADY_EXISTS';
      throw error;
    }

    if (await this.db.isEmailPermanentlyDeleted(normalizedEmail)) {
      const error: any = new Error('This email address was permanently deleted and can no longer be used to register.');
      error.statusCode = 409;
      error.code = 'EMAIL_PERMANENTLY_DELETED';
      throw error;
    }

    const { hash, salt } = this.hashPassword(password);
    const user = await this.db.createUser({
      email: normalizedEmail,
      passwordHash: hash,
      passwordSalt: salt,
      name: name.trim(),
      role
    });

    const refreshToken = this.jwtService.generateRefreshToken();
    const tokenHash = this.jwtService.hashToken(refreshToken);
    const expiresAt = Date.now() + SESSION_EXPIRY_MS;
    const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
    const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
    await this.db.createSession(user.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);

    const accessToken = this.jwtService.generateAccessToken(user, fingerprintHash, deviceHash);

    await this.db.addAuditLog({
      userId: user.id,
      action: 'AUTH_REGISTER',
      resource: 'USER',
      resourceId: user.id,
      details: { email: user.email },
      ipAddress
    });

    return { user, accessToken, refreshToken, expiresAt };
    } catch (error: any) {
      console.error('[AUTH FAILURE]', error?.message, error?.stack);
      throw error;
    }
  }

  public async login(
    email: string,
    password: string,
    ipAddress?: string,
    userAgent?: string,
    entropyToken?: string
  ): Promise<{ user: UserProfile; accessToken: string; refreshToken: string; expiresAt: number }> {
    try {
    const normalizedEmail = email.trim().toLowerCase();

    if (await this.lockoutService.isLocked(normalizedEmail)) {
      const remaining = await this.lockoutService.getRemainingAttempts(normalizedEmail);
      const error: any = new Error(`Account temporarily locked. Please wait ${Math.ceil(15 * 60 / 60)} minutes.`);
      error.statusCode = 429;
      error.code = 'ACCOUNT_LOCKED';
      error.remaining = remaining;
      throw error;
    }

    const userWithSecrets = await this.db.getUserByEmail(normalizedEmail);

    if (!userWithSecrets) {
      await this.lockoutService.recordFailedAttempt(normalizedEmail);
      const error: any = new Error('Invalid email or password');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const isValid = this.verifyPassword(password, userWithSecrets.passwordHash, userWithSecrets.passwordSalt);
    if (!isValid) {
      await this.lockoutService.recordFailedAttempt(normalizedEmail);
      const error: any = new Error('Invalid email or password');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    await this.lockoutService.resetAttempts(normalizedEmail);

    const user: UserProfile = {
      id: userWithSecrets.id,
      email: userWithSecrets.email,
      name: userWithSecrets.name,
      role: userWithSecrets.role, // strictly preserved from DB
      createdAt: userWithSecrets.createdAt
    };

    const activeSessionsCount = await this.db.countActiveSessions(user.id);
    if (activeSessionsCount >= MAX_SESSIONS_PER_USER) {
      await this.db.revokeOldestSession(user.id);
    }

    const refreshToken = this.jwtService.generateRefreshToken();
    const tokenHash = this.jwtService.hashToken(refreshToken);
    const expiresAt = Date.now() + SESSION_EXPIRY_MS;
    const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
    const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
    await this.db.createSession(user.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);

    const accessToken = this.jwtService.generateAccessToken(user, fingerprintHash, deviceHash);

    await this.db.addAuditLog({
      userId: user.id,
      action: 'AUTH_LOGIN',
      resource: 'USER',
      resourceId: user.id,
      details: { email: user.email, name: user.name, role: user.role },
      ipAddress
    });

    return { user, accessToken, refreshToken, expiresAt };
    } catch (error: any) {
      console.error('[AUTH FAILURE]', error?.message, error?.stack);
      throw error;
    }
  }

  public async validateToken(token: string): Promise<UserProfile> {
    return (await this.validateAccessToken(token)).user;
  }

  public async validateAccessToken(token: string): Promise<{ user: UserProfile; fingerprintHash?: string; deviceHash?: string }> {
    if (!token) {
      const error: any = new Error('Authentication token required');
      error.statusCode = 401;
      error.code = 'TOKEN_REQUIRED';
      throw error;
    }

    return this.jwtService.verifyAccessTokenWithFingerprint(token);
  }

  public async refreshAccessToken(refreshToken: string, ipAddress?: string, userAgent?: string, entropyToken?: string): Promise<{ accessToken: string; refreshToken: string; expiresAt: number }> {
    if (!refreshToken) {
      const error: any = new Error('Refresh token required');
      error.statusCode = 401;
      error.code = 'REFRESH_TOKEN_REQUIRED';
      throw error;
    }

    const tokenHash = this.jwtService.hashToken(refreshToken);
    const result = await this.db.getSessionByTokenHash(tokenHash);
    if (!result) {
      const error: any = new Error('Invalid refresh token');
      error.statusCode = 401;
      error.code = 'INVALID_REFRESH_TOKEN';
      throw error;
    }

    if (result.session.expiresAt < Date.now() || result.session.revokedAt) {
      const error: any = new Error('Refresh token expired or revoked');
      error.statusCode = 401;
      error.code = 'REFRESH_TOKEN_EXPIRED';
      throw error;
    }

    const storedFingerprint = result.session.fingerprintHash;
    const incomingFingerprint = this.computeFingerprint(ipAddress, userAgent, entropyToken);
    const incomingDevice = this.computeDeviceFingerprint(userAgent, entropyToken);
    if (result.session.userAgent) {
      const storedDevice = this.computeDeviceFingerprint(result.session.userAgent || undefined, undefined);
      if (storedDevice !== incomingDevice) {
        await this.db.revokeSession(tokenHash);
        await this.db.addAuditLog({
          userId: result.user.id,
          action: 'AUTH_SESSION_REVOKED',
          resource: 'SESSION',
          details: { reason: 'DEVICE_FINGERPRINT_MISMATCH' },
          ipAddress
        });
        const error: any = new Error('Session fingerprint changed. Please log in again.');
        error.statusCode = 401;
        error.code = 'SESSION_REVOKED';
        throw error;
      }
    }
    if (storedFingerprint && incomingFingerprint !== storedFingerprint) {
      console.warn('[AUTH] Network fingerprint drift detected — refreshing without revocation');
    }

    await this.db.revokeSession(tokenHash);

    const newRefreshToken = this.jwtService.generateRefreshToken();
    const newTokenHash = this.jwtService.hashToken(newRefreshToken);
    const expiresAt = Date.now() + SESSION_EXPIRY_MS;
    await this.db.createSession(result.user.id, newTokenHash, expiresAt, ipAddress, userAgent, incomingFingerprint);

    const accessToken = this.jwtService.generateAccessToken(result.user, incomingFingerprint, incomingDevice);

    await this.db.addAuditLog({
      userId: result.user.id,
      action: 'AUTH_REFRESH',
      resource: 'SESSION',
      details: { ip: ipAddress },
      ipAddress
    });

    return { accessToken, refreshToken: newRefreshToken, expiresAt };
  }

  public async googleLogin(
    idToken: string,
    ipAddress?: string,
    userAgent?: string,
    entropyToken?: string
  ): Promise<{ user: UserProfile; accessToken: string; refreshToken: string; expiresAt: number }> {
    try {
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });
      payload = ticket.getPayload();
    } catch {
      const error: any = new Error('Invalid Google token');
      error.statusCode = 401;
      error.code = 'GOOGLE_TOKEN_INVALID';
      throw error;
    }
    if (!payload || !payload.email) {
      const error: any = new Error('Invalid Google token — missing email');
      error.statusCode = 401;
      error.code = 'GOOGLE_TOKEN_INVALID';
      throw error;
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    let user = await this.db.getUserByEmail(normalizedEmail);

    if (!user) {
      if (await this.db.isEmailPermanentlyDeleted(normalizedEmail)) {
        const error: any = new Error('This email address was permanently deleted and can no longer be used.');
        error.statusCode = 409;
        error.code = 'EMAIL_PERMANENTLY_DELETED';
        throw error;
      }
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const { hash, salt } = this.hashPassword(randomPassword);
      const trialStartDate = Date.now();
      const trialEndDate = trialStartDate + 24 * 60 * 60 * 1000; // 24 hours
      const created = await this.db.createUser({
        email: normalizedEmail,
        passwordHash: hash,
        passwordSalt: salt,
        name: payload.name || payload.email.split('@')[0],
        role: 'USER',
        trialStartDate,
        trialEndDate
      });
      user = { ...created, passwordHash: hash, passwordSalt: salt };
    }

    const userProfile: UserProfile = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role, // strictly preserved from DB
      createdAt: user.createdAt
    };

    const activeSessionsCount = await this.db.countActiveSessions(userProfile.id);
    if (activeSessionsCount >= MAX_SESSIONS_PER_USER) {
      await this.db.revokeOldestSession(userProfile.id);
    }

    const refreshToken = this.jwtService.generateRefreshToken();
    const tokenHash = this.jwtService.hashToken(refreshToken);
    const expiresAt = Date.now() + SESSION_EXPIRY_MS;
    const fingerprintHash = this.computeFingerprint(ipAddress, userAgent, entropyToken);
    const deviceHash = this.computeDeviceFingerprint(userAgent, entropyToken);
    await this.db.createSession(userProfile.id, tokenHash, expiresAt, ipAddress, userAgent, fingerprintHash);

    const accessToken = this.jwtService.generateAccessToken(userProfile, fingerprintHash, deviceHash);

    await this.db.addAuditLog({
      userId: userProfile.id,
      action: 'AUTH_GOOGLE_LOGIN',
      resource: 'USER',
      resourceId: userProfile.id,
      details: { email: userProfile.email, provider: 'google' },
      ipAddress
    });

    return { user: userProfile, accessToken, refreshToken, expiresAt };
    } catch (error: any) {
      console.error('[AUTH FAILURE]', error?.message, error?.stack);
      throw error;
    }
  }

  public async logout(token: string, userId?: string, ipAddress?: string): Promise<void> {
    if (!token) return;
    const tokenHash = this.jwtService.hashToken(token);
    await this.db.revokeSession(tokenHash);

    if (userId) {
      await this.db.addAuditLog({
        userId,
        action: 'AUTH_LOGOUT',
        resource: 'SESSION',
        ipAddress
      });
    }
  }
}

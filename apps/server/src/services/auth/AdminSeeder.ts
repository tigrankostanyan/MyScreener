import { DatabaseService } from '../../db/database.js';
import { AuthService } from './AuthService.js';

export async function seedAdmin(db: DatabaseService, authService: AuthService): Promise<void> {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const name = (process.env.ADMIN_NAME || '').trim() || 'Administrator';

  if (!email || !password) {
    return;
  }

  const existing = await db.getUserByEmail(email);

  if (existing) {
    const promoted = existing.role !== 'ADMIN';
    if (promoted) {
      await db.updateUserRole(existing.id, 'ADMIN');
      console.log(`[AdminSeed] Promoted existing account to ADMIN: ${email}`);
    }

    if (!authService.verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
      const { hash, salt } = authService.hashPassword(password);
      await db.updateUserPassword(existing.id, hash, salt);
      console.log(`[AdminSeed] Updated administrator password: ${email}`);
    }
    return;
  }

  const { hash, salt } = authService.hashPassword(password);
  await db.createUser({
    email,
    passwordHash: hash,
    passwordSalt: salt,
    name,
    role: 'ADMIN',
  });
  console.log(`[AdminSeed] Created administrator account: ${email}`);
}

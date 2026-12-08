import { userRepo } from '../../repositories/index.js';
import { AuthService } from './AuthService.js';

export async function seedAdmin(authService: AuthService = AuthService.getInstance()): Promise<void> {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const name = (process.env.ADMIN_NAME || '').trim() || 'Administrator';

  if (!email || !password) {
    return;
  }

  const existing = await userRepo.findByEmail(email);

  if (existing) {
    if (existing.role !== 'ADMIN') {
      await userRepo.updateRole(existing.id, 'ADMIN');
      console.log(`[AdminSeed] Promoted existing account to ADMIN: ${email}`);
    }

    if (!authService.verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
      const { hash, salt } = authService.hashPassword(password);
      await userRepo.updatePassword(existing.id, hash, salt);
      console.log(`[AdminSeed] Updated administrator password: ${email}`);
    }
    return;
  }

  const { hash, salt } = authService.hashPassword(password);
  await userRepo.createUser({
    email,
    passwordHash: hash,
    passwordSalt: salt,
    name,
    role: 'ADMIN',
  });
  console.log(`[AdminSeed] Created administrator account: ${email}`);
}

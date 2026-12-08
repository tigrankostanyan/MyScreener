import '../env.js';
import { Sequelize } from 'sequelize';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (MySQL connection).`);
  }
  return value;
}

let sequelizeInstance: Sequelize | null = null;

export function getSequelize(): Sequelize {
  if (!sequelizeInstance) {
    const host = process.env.DB_HOST === 'localhost' ? '127.0.0.1' : process.env.DB_HOST || '127.0.0.1';

    const useSsl = process.env.DB_SSL === 'true';

    sequelizeInstance = new Sequelize(requireEnv('DB_NAME'), requireEnv('DB_USERNAME'), process.env.DB_PASSWORD ?? '', {
      host,
      port: Number(process.env.DB_PORT) || 3306,
      dialect: 'mysql',
      dialectOptions: useSsl ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } } : undefined,
      logging: false,
      timezone: '+00:00',
      pool: {
        max: Number(process.env.DB_POOL_MAX) || 25,
        min: Number(process.env.DB_POOL_MIN) || 2,
        acquire: 20_000,
        idle: 5_000,
      },
      define: {
        underscored: true,
        timestamps: false,
        freezeTableName: true,
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci',
      },
    });
  }
  return sequelizeInstance;
}

export async function initSequelize(): Promise<void> {
  await getSequelize().authenticate();
}

export async function closeSequelize(): Promise<void> {
  if (sequelizeInstance) {
    await sequelizeInstance.close();
    sequelizeInstance = null;
  }
}

export const sequelize = getSequelize();

import './env.js';
import fs from 'fs';
import { Sequelize } from 'sequelize';
import { logger } from './logger.js';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (MySQL connection).`);
  }
  return value;
}

const rawDbHost = (process.env.DB_HOST || '127.0.0.1').trim();
const isLocalHost = rawDbHost === 'localhost' || rawDbHost === '127.0.0.1';
const dbHost = rawDbHost === 'localhost' ? '127.0.0.1' : rawDbHost;
const dbPort = Number(process.env.DB_PORT) || 3306;
const useSsl = process.env.DB_SSL === 'true';

const socketCandidates = [
  process.env.DB_SOCKET,
  ...(process.platform === 'linux' && isLocalHost
    ? ['/var/lib/mysql/mysql.sock', '/run/mysqld/mysqld.sock', '/var/run/mysqld/mysqld.sock']
    : []),
].filter((p): p is string => Boolean(p && p.trim()));

const dbSocket = socketCandidates.find((p) => fs.existsSync(p));

const dialectOptions: Record<string, any> = {};
if (dbSocket) {
  dialectOptions.socketPath = dbSocket;
}
if (useSsl) {
  dialectOptions.ssl = { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' };
}

const con = new Sequelize(
  requireEnv('DB_NAME'),
  requireEnv('DB_USERNAME'),
  process.env.DB_PASSWORD ?? '',
  {
    host: dbHost,
    port: dbPort,
    dialect: 'mysql',
    dialectOptions: Object.keys(dialectOptions).length > 0 ? dialectOptions : undefined,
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
  },
);

let initialized = false;

export async function syncSchema(): Promise<void> {
  const canAlterSchema = process.env.DB_SYNC_ALTER === 'true';
  await con.sync(canAlterSchema ? { alter: true } : {});

  const queryInterface = con.getQueryInterface();
  for (const model of Object.values(con.models)) {
    const tableName = String(model.getTableName());
    try {
      const existingColumns = await queryInterface.describeTable(tableName);
      for (const [attributeName, attribute] of Object.entries(model.getAttributes())) {
        const columnName = (attribute as any).field || attributeName;
        if (!existingColumns[columnName]) {
          await queryInterface.addColumn(tableName, columnName, attribute as any);
          logger.info(`[DB] Added missing column: ${tableName}.${columnName}`);
        }
      }
    } catch (err: any) {
      logger.error(`[DB] Schema update skipped for ${tableName}: ${err?.message || err}`);
    }
  }
}

export async function initDb(): Promise<void> {
  if (initialized) return;
  await con.authenticate();
  await syncSchema();
  initialized = true;
  logger.info('Sequelize connected to MySQL database');
}

export function isDbReady(): boolean {
  return initialized;
}

export async function closeDb(): Promise<void> {
  if (!initialized) return;
  await con.close();
  initialized = false;
}

export { con, con as sequelize, Sequelize };
export default { con, Sequelize, initDb, syncSchema, closeDb };

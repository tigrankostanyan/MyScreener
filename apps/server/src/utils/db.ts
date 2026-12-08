import './env.js';
import { Sequelize } from 'sequelize';
import { logger } from './logger.js';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name} (MySQL connection).`);
  }
  return value;
}

const dbHost =
  process.env.DB_HOST === 'localhost' ? '127.0.0.1' : process.env.DB_HOST || '127.0.0.1';
const dbPort = Number(process.env.DB_PORT) || 3306;
const useSsl = process.env.DB_SSL === 'true';

const con = new Sequelize(
  requireEnv('DB_NAME'),
  requireEnv('DB_USERNAME'),
  process.env.DB_PASSWORD ?? '',
  {
    host: dbHost,
    port: dbPort,
    dialect: 'mysql',
    dialectOptions: useSsl
      ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } }
      : undefined,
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

export async function closeDb(): Promise<void> {
  if (!initialized) return;
  await con.close();
  initialized = false;
}

export { con, con as sequelize, Sequelize };
export default { con, Sequelize, initDb, syncSchema, closeDb };

import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class UserSettings extends Model<InferAttributes<UserSettings>, InferCreationAttributes<UserSettings>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare theme: CreationOptional<string>;
  declare decimalPrecision: CreationOptional<number>;
  declare currency: CreationOptional<string>;
  declare refreshRateMs: CreationOptional<number>;
  declare defaultPresetId: CreationOptional<string | null>;
  declare defaultCrossExchangeAggregation: CreationOptional<number>;
  declare wallMinVolumeDefaultUsd: CreationOptional<number>;
  declare wallMinDurationDefaultSec: CreationOptional<number>;
  declare wallDistanceDefaultPercent: CreationOptional<number>;
  declare enabledExchanges: CreationOptional<string>;
  declare soundEnabled: CreationOptional<number>;
  declare telegramBotToken: CreationOptional<string | null>;
  declare telegramChatId: CreationOptional<string | null>;
  declare emailRecipient: CreationOptional<string | null>;
  declare webhookUrl: CreationOptional<string | null>;
  declare finnhubApiKey: CreationOptional<string | null>;
  declare polygonApiKey: CreationOptional<string | null>;
  declare updatedAt: CreationOptional<number | null>;
}

UserSettings.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), unique: true, allowNull: true },
    theme: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'dark' },
    decimalPrecision: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
    currency: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'USD' },
    refreshRateMs: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1000 },
    defaultPresetId: { type: DataTypes.STRING(64), allowNull: true },
    defaultCrossExchangeAggregation: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    wallMinVolumeDefaultUsd: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 500000 },
    wallMinDurationDefaultSec: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 15 },
    wallDistanceDefaultPercent: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 2.5 },
    enabledExchanges: { type: DataTypes.STRING(512), allowNull: false, defaultValue: 'BINANCE,BYBIT,MEXC,OKX,GATE,BITGET,KUCOIN,HYPERLIQUID,ASTERDEX,KRAKEN,BINGX,LIGHTER,STOCK_EXCHANGE' },
    soundEnabled: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    telegramBotToken: { type: DataTypes.TEXT, allowNull: true },
    telegramChatId: { type: DataTypes.STRING(64), allowNull: true },
    emailRecipient: { type: DataTypes.STRING(255), allowNull: true },
    webhookUrl: { type: DataTypes.TEXT, allowNull: true },
    finnhubApiKey: { type: DataTypes.TEXT, allowNull: true },
    polygonApiKey: { type: DataTypes.TEXT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'UserSettings',
    tableName: 'user_settings',
  }
);

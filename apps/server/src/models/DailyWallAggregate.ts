import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class DailyWallAggregate extends Model<InferAttributes<DailyWallAggregate>, InferCreationAttributes<DailyWallAggregate>> {
  declare id: CreationOptional<string>;
  declare date: CreationOptional<string | null>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare marketType: CreationOptional<string | null>;
  declare wallCount: CreationOptional<number>;
  declare bidWallCount: CreationOptional<number>;
  declare askWallCount: CreationOptional<number>;
  declare avgVolumeUsd: CreationOptional<number>;
  declare peakVolumeUsd: CreationOptional<number>;
  declare avgDurationSeconds: CreationOptional<number>;
  declare filledCount: CreationOptional<number>;
  declare removedCount: CreationOptional<number>;
  declare createdAt: CreationOptional<number | null>;
}

DailyWallAggregate.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    date: { type: DataTypes.STRING(10), allowNull: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    marketType: { type: DataTypes.STRING(32), allowNull: true },
    wallCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    bidWallCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    askWallCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    avgVolumeUsd: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
    peakVolumeUsd: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
    avgDurationSeconds: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 0 },
    filledCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    removedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'DailyWallAggregate',
    tableName: 'daily_wall_aggregates',
    indexes: [
      {
        unique: true,
        fields: ['date', 'symbol', 'exchange', 'market_type'],
      },
    ],
  }
);

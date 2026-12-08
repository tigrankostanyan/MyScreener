import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class WallHistory extends Model<InferAttributes<WallHistory>, InferCreationAttributes<WallHistory>> {
  declare id: CreationOptional<string>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare marketType: CreationOptional<string | null>;
  declare side: CreationOptional<string | null>;
  declare price: CreationOptional<number | null>;
  declare volumeUsd: CreationOptional<number | null>;
  declare referencePrice: CreationOptional<number | null>;
  declare distancePercent: CreationOptional<number | null>;
  declare firstSeenAt: CreationOptional<number | null>;
  declare lastSeenAt: CreationOptional<number | null>;
  declare durationSeconds: CreationOptional<number | null>;
  declare finalState: CreationOptional<string | null>;
  declare fillPercentage: CreationOptional<number | null>;
  declare peakVolumeUsd: CreationOptional<number | null>;
  declare isAggregated: CreationOptional<number>;
  declare createdAt: CreationOptional<number | null>;
}

WallHistory.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    marketType: { type: DataTypes.STRING(32), allowNull: true },
    side: { type: DataTypes.STRING(16), allowNull: true },
    price: { type: DataTypes.DOUBLE, allowNull: true },
    volumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    referencePrice: { type: DataTypes.DOUBLE, allowNull: true },
    distancePercent: { type: DataTypes.DOUBLE, allowNull: true },
    firstSeenAt: { type: DataTypes.BIGINT, allowNull: true },
    lastSeenAt: { type: DataTypes.BIGINT, allowNull: true },
    durationSeconds: { type: DataTypes.INTEGER, allowNull: true },
    finalState: { type: DataTypes.STRING(32), allowNull: true },
    fillPercentage: { type: DataTypes.DOUBLE, allowNull: true },
    peakVolumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    isAggregated: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'WallHistory',
    tableName: 'wall_history',
    indexes: [
      { fields: ['symbol', 'exchange', 'created_at'] },
    ],
  }
);

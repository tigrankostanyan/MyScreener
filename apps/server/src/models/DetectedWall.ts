import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class DetectedWall extends Model<InferAttributes<DetectedWall>, InferCreationAttributes<DetectedWall>> {
  declare id: CreationOptional<string>;
  declare symbol: CreationOptional<string | null>;
  declare exchange: CreationOptional<string | null>;
  declare marketType: CreationOptional<string | null>;
  declare side: CreationOptional<string | null>;
  declare price: CreationOptional<number | null>;
  declare volumeAmount: CreationOptional<number | null>;
  declare volumeUsd: CreationOptional<number | null>;
  declare referencePrice: CreationOptional<number | null>;
  declare distancePercent: CreationOptional<number | null>;
  declare firstSeenAt: CreationOptional<number | null>;
  declare lastSeenAt: CreationOptional<number | null>;
  declare durationSeconds: CreationOptional<number | null>;
  declare state: CreationOptional<string | null>;
  declare initialVolumeUsd: CreationOptional<number | null>;
  declare peakVolumeUsd: CreationOptional<number | null>;
  declare remainingVolumeUsd: CreationOptional<number | null>;
  declare isAggregated: CreationOptional<number>;
  declare contributingExchanges: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

DetectedWall.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    symbol: { type: DataTypes.STRING(64), allowNull: true },
    exchange: { type: DataTypes.STRING(32), allowNull: true },
    marketType: { type: DataTypes.STRING(32), allowNull: true },
    side: { type: DataTypes.STRING(16), allowNull: true },
    price: { type: DataTypes.DOUBLE, allowNull: true },
    volumeAmount: { type: DataTypes.DOUBLE, allowNull: true },
    volumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    referencePrice: { type: DataTypes.DOUBLE, allowNull: true },
    distancePercent: { type: DataTypes.DOUBLE, allowNull: true },
    firstSeenAt: { type: DataTypes.BIGINT, allowNull: true },
    lastSeenAt: { type: DataTypes.BIGINT, allowNull: true },
    durationSeconds: { type: DataTypes.INTEGER, allowNull: true },
    state: { type: DataTypes.STRING(32), allowNull: true },
    initialVolumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    peakVolumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    remainingVolumeUsd: { type: DataTypes.DOUBLE, allowNull: true },
    isAggregated: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    contributingExchanges: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'DetectedWall',
    tableName: 'detected_walls',
    indexes: [
      { fields: ['symbol'] },
      { fields: ['exchange'] },
      { fields: ['state'] },
    ],
  }
);

import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class BillingEvent extends Model<InferAttributes<BillingEvent>, InferCreationAttributes<BillingEvent>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string>;
  declare eventType: CreationOptional<string>;
  declare plan: CreationOptional<string | null>;
  declare provider: CreationOptional<string>;
  declare details: CreationOptional<string | null>;
  declare ipAddress: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
}

BillingEvent.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    eventType: { type: DataTypes.STRING(128), allowNull: false },
    plan: { type: DataTypes.STRING(32), allowNull: true },
    provider: { type: DataTypes.STRING(64), allowNull: false },
    details: { type: DataTypes.TEXT, allowNull: true },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'BillingEvent',
    tableName: 'billing_events',
    indexes: [
      { fields: ['user_id', 'created_at'] },
    ],
  }
);

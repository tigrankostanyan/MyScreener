import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class Subscription extends Model<InferAttributes<Subscription>, InferCreationAttributes<Subscription>> {
  declare userId: CreationOptional<string>;
  declare plan: CreationOptional<string>;
  declare status: CreationOptional<string>;
  declare billingProvider: CreationOptional<string>;
  declare externalCustomerId: CreationOptional<string | null>;
  declare externalSubscriptionId: CreationOptional<string | null>;
  declare currentPeriodStart: CreationOptional<number | null>;
  declare currentPeriodEnd: CreationOptional<number | null>;
  declare cancelAtPeriodEnd: CreationOptional<number>;
  declare trialEndsAt: CreationOptional<number | null>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

Subscription.init(
  {
    userId: { type: DataTypes.STRING(64), primaryKey: true },
    plan: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'FREE' },
    status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'active' },
    billingProvider: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'manual' },
    externalCustomerId: { type: DataTypes.STRING(255), allowNull: true },
    externalSubscriptionId: { type: DataTypes.STRING(255), allowNull: true },
    currentPeriodStart: { type: DataTypes.BIGINT, allowNull: true },
    currentPeriodEnd: { type: DataTypes.BIGINT, allowNull: true },
    cancelAtPeriodEnd: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    trialEndsAt: { type: DataTypes.BIGINT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'Subscription',
    tableName: 'subscriptions',
  }
);

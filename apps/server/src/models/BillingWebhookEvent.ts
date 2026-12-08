import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class BillingWebhookEvent extends Model<InferAttributes<BillingWebhookEvent>, InferCreationAttributes<BillingWebhookEvent>> {
  declare eventId: CreationOptional<string>;
  declare provider: CreationOptional<string>;
  declare eventType: CreationOptional<string>;
  declare payloadHash: CreationOptional<string | null>;
  declare processedAt: CreationOptional<number | null>;
  declare status: CreationOptional<string | null>;
}

BillingWebhookEvent.init(
  {
    eventId: { type: DataTypes.STRING(255), primaryKey: true },
    provider: { type: DataTypes.STRING(64), allowNull: false },
    eventType: { type: DataTypes.STRING(128), allowNull: false },
    payloadHash: { type: DataTypes.STRING(128), allowNull: true },
    processedAt: { type: DataTypes.BIGINT, allowNull: true },
    status: { type: DataTypes.STRING(32), allowNull: true },
  },
  {
    sequelize,
    modelName: 'BillingWebhookEvent',
    tableName: 'billing_webhook_events',
  }
);

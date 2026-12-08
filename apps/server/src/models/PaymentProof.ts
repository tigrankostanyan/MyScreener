import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class PaymentProof extends Model<InferAttributes<PaymentProof>, InferCreationAttributes<PaymentProof>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string>;
  declare plan: CreationOptional<string>;
  declare interval: CreationOptional<string>;
  declare amountUsd: CreationOptional<number>;
  declare currency: CreationOptional<string>;
  declare imageData: CreationOptional<string>;
  declare mimeType: CreationOptional<string>;
  declare note: CreationOptional<string | null>;
  declare status: CreationOptional<string>;
  declare reviewedBy: CreationOptional<string | null>;
  declare reviewedAt: CreationOptional<number | null>;
  declare createdAt: CreationOptional<number | null>;
}

PaymentProof.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    plan: { type: DataTypes.STRING(32), allowNull: false },
    interval: { type: DataTypes.STRING(16), allowNull: false },
    amountUsd: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    currency: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'USD' },
    imageData: { type: DataTypes.TEXT({ length: 'long' }), allowNull: false },
    mimeType: { type: DataTypes.STRING(128), allowNull: false },
    note: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(32), allowNull: false, defaultValue: 'pending' },
    reviewedBy: { type: DataTypes.STRING(64), allowNull: true },
    reviewedAt: { type: DataTypes.BIGINT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'PaymentProof',
    tableName: 'payment_proofs',
    indexes: [{ fields: ['user_id', 'created_at'] }],
  }
);

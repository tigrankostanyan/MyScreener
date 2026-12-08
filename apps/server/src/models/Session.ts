import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  declare id: CreationOptional<string>;
  declare tokenHash: CreationOptional<string | null>;
  declare userId: CreationOptional<string | null>;
  declare expiresAt: CreationOptional<number | null>;
  declare ipAddress: CreationOptional<string | null>;
  declare userAgent: CreationOptional<string | null>;
  declare fingerprintHash: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
  declare revokedAt: CreationOptional<number | null>;
}

Session.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    tokenHash: { type: DataTypes.STRING(128), unique: true, allowNull: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    expiresAt: { type: DataTypes.BIGINT, allowNull: true },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true },
    userAgent: { type: DataTypes.STRING(512), allowNull: true },
    fingerprintHash: { type: DataTypes.STRING(128), allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
    revokedAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'Session',
    tableName: 'sessions',
  }
);

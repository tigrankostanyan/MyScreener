import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class LoginAttempt extends Model<InferAttributes<LoginAttempt>, InferCreationAttributes<LoginAttempt>> {
  declare id: CreationOptional<number>;
  declare identifier: string;
  declare ipAddress: string;
  declare success: CreationOptional<boolean>;
  declare attemptedAt: CreationOptional<number>;
}

LoginAttempt.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    identifier: { type: DataTypes.STRING(255), allowNull: false },
    ipAddress: { type: DataTypes.STRING(45), allowNull: false, field: 'ip_address' },
    success: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    attemptedAt: { type: DataTypes.BIGINT, allowNull: false, field: 'attempted_at' },
  },
  {
    sequelize,
    modelName: 'LoginAttempt',
    tableName: 'login_attempts',
    indexes: [
      { fields: ['identifier'] },
      { fields: ['ip_address'] },
      { fields: ['attempted_at'] },
      { fields: ['identifier', 'ip_address', 'attempted_at'] },
    ],
  }
);

import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>;
  declare email: CreationOptional<string | null>;
  declare passwordHash: CreationOptional<string | null>;
  declare passwordSalt: CreationOptional<string | null>;
  declare name: CreationOptional<string | null>;
  declare role: CreationOptional<string>;
  declare status: CreationOptional<'active' | 'suspended'>;
  declare lastActiveAt: CreationOptional<number | null>;
  declare trialStartDate: CreationOptional<number | null>;
  declare trialEndDate: CreationOptional<number | null>;
  declare createdAt: CreationOptional<number | null>;
  declare updatedAt: CreationOptional<number | null>;
}

User.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    email: { type: DataTypes.STRING(255), unique: true, allowNull: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: true },
    passwordSalt: { type: DataTypes.STRING(255), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: true },
    role: { type: DataTypes.ENUM('user', 'trader', 'admin'), allowNull: false, defaultValue: 'user' },
    status: { type: DataTypes.ENUM('active', 'suspended'), allowNull: false, defaultValue: 'active' },
    lastActiveAt: { type: DataTypes.BIGINT, allowNull: true, field: 'last_active_at' },
    trialStartDate: { type: DataTypes.BIGINT, allowNull: true, field: 'trial_start_date' },
    trialEndDate: { type: DataTypes.BIGINT, allowNull: true, field: 'trial_end_date' },
    createdAt: { type: DataTypes.BIGINT, allowNull: true, field: 'created_at' },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'updated_at' },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
  }
);

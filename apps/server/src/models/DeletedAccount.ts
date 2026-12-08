import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class DeletedAccount extends Model<InferAttributes<DeletedAccount>, InferCreationAttributes<DeletedAccount>> {
  declare id: CreationOptional<string>;
  declare email: CreationOptional<string>;
  declare deletedAt: CreationOptional<number | null>;
}

DeletedAccount.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
    deletedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'deleted_at' },
  },
  {
    sequelize,
    modelName: 'DeletedAccount',
    tableName: 'deleted_accounts',
  }
);

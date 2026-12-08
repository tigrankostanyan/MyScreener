import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export class SavedFilterPreset extends Model<InferAttributes<SavedFilterPreset>, InferCreationAttributes<SavedFilterPreset>> {
  declare id: CreationOptional<string>;
  declare userId: CreationOptional<string | null>;
  declare name: CreationOptional<string | null>;
  declare isDefault: CreationOptional<number>;
  declare filtersJson: CreationOptional<string | null>;
  declare createdAt: CreationOptional<number | null>;
}

SavedFilterPreset.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    userId: { type: DataTypes.STRING(64), allowNull: true },
    name: { type: DataTypes.STRING(255), allowNull: true },
    isDefault: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    filtersJson: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.BIGINT, allowNull: true },
  },
  {
    sequelize,
    modelName: 'SavedFilterPreset',
    tableName: 'saved_filter_presets',
  }
);

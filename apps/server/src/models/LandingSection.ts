import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class LandingSection extends Model<
  InferAttributes<LandingSection>,
  InferCreationAttributes<LandingSection>
> {
  declare id: string; // e.g. 'steps'
  declare title: CreationOptional<string | null>;
  declare accentTitle: CreationOptional<string | null>;
  declare subtitle: CreationOptional<string | null>;
  declare itemsJson: CreationOptional<string>;
  declare updatedAt: CreationOptional<number | null>;
}

LandingSection.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    title: { type: DataTypes.STRING(255), allowNull: true },
    accentTitle: { type: DataTypes.STRING(255), allowNull: true, field: 'accent_title' },
    subtitle: { type: DataTypes.TEXT, allowNull: true },
    itemsJson: { type: DataTypes.TEXT, allowNull: false, defaultValue: '[]', field: 'items_json' },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'updated_at' },
  },
  {
    sequelize,
    modelName: 'LandingSection',
    tableName: 'landing_sections',
  },
);

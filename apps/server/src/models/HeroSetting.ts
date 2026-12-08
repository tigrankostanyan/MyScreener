import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class HeroSetting extends Model<InferAttributes<HeroSetting>, InferCreationAttributes<HeroSetting>> {
  declare id: CreationOptional<string>;
  declare eyebrow: CreationOptional<string | null>;
  declare titleLine1: CreationOptional<string | null>;
  declare titleLine2Prefix: CreationOptional<string | null>;
  declare titleLine2Accent: CreationOptional<string | null>;
  declare subtitle: CreationOptional<string | null>;
  declare primaryCtaText: CreationOptional<string | null>;
  declare secondaryCtaText: CreationOptional<string | null>;
  declare backgroundImageUrl: CreationOptional<string | null>;
  declare updatedAt: CreationOptional<number | null>;
}

HeroSetting.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true, defaultValue: 'default' },
    eyebrow: { type: DataTypes.STRING(255), allowNull: true },
    titleLine1: { type: DataTypes.STRING(255), allowNull: true, field: 'title_line_1' },
    titleLine2Prefix: { type: DataTypes.STRING(255), allowNull: true, field: 'title_line_2_prefix' },
    titleLine2Accent: { type: DataTypes.STRING(255), allowNull: true, field: 'title_line_2_accent' },
    subtitle: { type: DataTypes.TEXT, allowNull: true },
    primaryCtaText: { type: DataTypes.STRING(120), allowNull: true, field: 'primary_cta_text' },
    secondaryCtaText: { type: DataTypes.STRING(120), allowNull: true, field: 'secondary_cta_text' },
    backgroundImageUrl: { type: DataTypes.STRING(512), allowNull: true, field: 'background_image_url' },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'updated_at' },
  },
  {
    sequelize,
    modelName: 'HeroSetting',
    tableName: 'hero_settings',
  },
);

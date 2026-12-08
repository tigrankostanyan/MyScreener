import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class SiteSetting extends Model<InferAttributes<SiteSetting>, InferCreationAttributes<SiteSetting>> {
  declare id: CreationOptional<string>;
  declare siteName: CreationOptional<string>;
  declare tagline: CreationOptional<string | null>;
  declare supportEmail: CreationOptional<string | null>;
  declare logoUrl: CreationOptional<string | null>;
  declare announcementEnabled: CreationOptional<number>;
  declare announcementText: CreationOptional<string | null>;
  declare footerText: CreationOptional<string | null>;
  declare maintenanceMode: CreationOptional<number>;
  declare updatedAt: CreationOptional<number | null>;
}

SiteSetting.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true, defaultValue: 'default' },
    siteName: { type: DataTypes.STRING(120), allowNull: false, defaultValue: 'MyScreener', field: 'site_name' },
    tagline: { type: DataTypes.STRING(255), allowNull: true },
    supportEmail: { type: DataTypes.STRING(255), allowNull: true, field: 'support_email' },
    logoUrl: { type: DataTypes.STRING(512), allowNull: true, field: 'logo_url' },
    announcementEnabled: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0, field: 'announcement_enabled' },
    announcementText: { type: DataTypes.STRING(500), allowNull: true, field: 'announcement_text' },
    footerText: { type: DataTypes.STRING(500), allowNull: true, field: 'footer_text' },
    maintenanceMode: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0, field: 'maintenance_mode' },
    updatedAt: { type: DataTypes.BIGINT, allowNull: true, field: 'updated_at' },
  },
  {
    sequelize,
    modelName: 'SiteSetting',
    tableName: 'site_settings',
  },
);

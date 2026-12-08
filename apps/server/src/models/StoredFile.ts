import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';
import { deleteStoredFile } from '../services/storage/diskCleanup.js';

export class StoredFile extends Model<InferAttributes<StoredFile>, InferCreationAttributes<StoredFile>> {
  declare id: CreationOptional<string>;
  declare tableName: string;
  declare rowId: string;
  declare colName: CreationOptional<string | null>;
  declare title: CreationOptional<string | null>;
  declare nameOriginal: string;
  declare nameUsed: string;
  declare name: string;
  declare ext: string;
  declare type: string;
  declare sizesJson: string;
  declare url: string;
  declare sort: CreationOptional<number>;
  declare createdAt: CreationOptional<number>;
}

StoredFile.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    tableName: { type: DataTypes.STRING(64), allowNull: false, field: 'table_name' },
    rowId: { type: DataTypes.STRING(64), allowNull: false, field: 'row_id' },
    colName: { type: DataTypes.STRING(64), allowNull: true, field: 'col_name' },
    title: { type: DataTypes.STRING(255), allowNull: true },
    nameOriginal: { type: DataTypes.STRING(255), allowNull: false, field: 'name_original' },
    nameUsed: { type: DataTypes.STRING(64), allowNull: false, field: 'name_used' },
    name: { type: DataTypes.STRING(128), allowNull: false },
    ext: { type: DataTypes.STRING(32), allowNull: false },
    type: { type: DataTypes.STRING(64), allowNull: false },
    sizesJson: { type: DataTypes.TEXT, allowNull: false, field: 'sizes_json', defaultValue: '{}' },
    url: { type: DataTypes.STRING(512), allowNull: false },
    sort: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: { type: DataTypes.BIGINT, allowNull: false, field: 'created_at' },
  },
  {
    sequelize,
    modelName: 'StoredFile',
    tableName: 'stored_files',
    indexes: [
      { name: 'stored_files_table_row', fields: ['table_name', 'row_id'] },
      { name: 'stored_files_row_used', fields: ['row_id', 'name_used'] },
    ],
    hooks: {
      beforeDestroy: async (file) => {
        await deleteStoredFile({
          tableName: file.tableName,
          name: file.name,
          ext: file.ext,
          type: file.type,
          nameUsed: file.nameUsed,
        });
      },
    },
  },
);

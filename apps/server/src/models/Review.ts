import { DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { sequelize } from '../utils/db.js';

export class Review extends Model<InferAttributes<Review>, InferCreationAttributes<Review>> {
  declare id: CreationOptional<string>;
  declare authorName: string;
  declare authorMeta: string;
  declare rating: CreationOptional<number>;
  declare title: string;
  declare body: string;
  declare visible: CreationOptional<number>;
  declare sortOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<number>;
}

Review.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    authorName: { type: DataTypes.STRING(120), allowNull: false, field: 'author_name' },
    authorMeta: { type: DataTypes.STRING(160), allowNull: false, defaultValue: 'Crypto Trader', field: 'author_meta' },
    rating: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
    title: { type: DataTypes.STRING(200), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    visible: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1 },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    createdAt: { type: DataTypes.BIGINT, allowNull: false, field: 'created_at' },
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
  },
);

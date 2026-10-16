import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Product } from './products/entities/product.entity';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [Product],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});

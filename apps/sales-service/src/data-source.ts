import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { Sale } from './sales/entities/sale.entity';
import { SaleItem } from './sales/entities/sale-item.entity';
import { SaleReturn } from './sales/entities/sale-return.entity';
import { SaleReturnItem } from './sales/entities/sale-return-item.entity';

dotenv.config({ path: '.env' });

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [Sale, SaleItem, SaleReturn, SaleReturnItem],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});

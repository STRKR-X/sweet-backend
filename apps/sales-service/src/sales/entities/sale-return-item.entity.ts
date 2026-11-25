import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SaleReturn } from './sale-return.entity';

@Entity('sale_return_items')
export class SaleReturnItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  saleReturnId!: number;

  @ManyToOne(() => SaleReturn, (saleReturn) => saleReturn.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'saleReturnId' })
  saleReturn!: SaleReturn;

  @Column({ type: 'int' })
  productId!: number;

  @Column({ length: 150 })
  productName!: string;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  unitPrice!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  lineTotal!: number;
}

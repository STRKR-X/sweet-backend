import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Sale } from './sale.entity';
import { SaleReturnItem } from './sale-return-item.entity';

@Entity('sale_returns')
export class SaleReturn {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  saleId!: number;

  @ManyToOne(() => Sale, (sale) => sale.returns, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'saleId' })
  sale!: Sale;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  totalAmount!: number;

  // Part of totalAmount that was taken off the sale's paidAmount. Needed to
  // restore the payment exactly when the return is edited or deleted.
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  refundedAmount!: number;

  @OneToMany(() => SaleReturnItem, (item) => item.saleReturn, {
    cascade: true,
  })
  items!: SaleReturnItem[];

  @CreateDateColumn()
  createdAt!: Date;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SaleItem } from './sale-item.entity';
import { SaleReturn } from './sale-return.entity';

export enum ClientType {
  REGULAR = 'REGULAR',
  ONE_TIME = 'ONE_TIME',
}

export enum PaymentStatus {
  FULLY_PAID = 'FULLY_PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  ON_CREDIT = 'ON_CREDIT',
}

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 16 })
  clientType!: ClientType;

  @Column({ type: 'int', nullable: true })
  clientId!: number | null;

  @Column({ length: 150 })
  clientName!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  clientPhone!: string | null;

  @Column({ type: 'varchar', length: 20 })
  paymentStatus!: PaymentStatus;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  totalAmount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  paidAmount!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  dueAmount!: number;

  @OneToMany(() => SaleItem, (item) => item.sale, { cascade: true })
  items!: SaleItem[];

  @OneToMany(() => SaleReturn, (saleReturn) => saleReturn.sale)
  returns!: SaleReturn[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

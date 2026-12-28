import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum ReturnStockMovementType {
  TRANSFER = 'TRANSFER',
  WRITE_OFF = 'WRITE_OFF',
}

@Entity('return_stock_movements')
export class ReturnStockMovement {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index('IDX_return_stock_movements_product')
  @Column({ type: 'int' })
  productId!: number;

  // Snapshot, so that history stays readable after the product is deleted.
  @Column({ length: 150 })
  productName!: string;

  @Column({ type: 'varchar', length: 16 })
  type!: ReturnStockMovementType;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}

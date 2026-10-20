import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('product_price_history')
export class ProductPriceHistory {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  productId!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  oldPrice!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  newPrice!: number;

  @CreateDateColumn()
  changedAt!: Date;
}

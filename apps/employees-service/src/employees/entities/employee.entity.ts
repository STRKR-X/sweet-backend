import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  fullName!: string;

  @Column({ length: 100 })
  role!: string;

  // Null only for the seeded administrator, who logs in by phone.
  @Column({ type: 'varchar', length: 64, unique: true, nullable: true })
  username!: string | null;

  @Column({ select: false })
  passwordHash!: string;

  // Seeded service account: can log in but is hidden from the employees API.
  @Column({ type: 'boolean', default: false, select: false })
  isSystem!: boolean;

  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imageUrl!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

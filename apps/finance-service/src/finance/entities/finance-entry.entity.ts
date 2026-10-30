import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export enum FinanceDirection {
  CLIENT_OWES_US = "CLIENT_OWES_US",
  WE_OWE_CLIENT = "WE_OWE_CLIENT",
}

@Entity("finance_entries")
export class FinanceEntry {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "int" })
  clientId!: number;

  @Column({ type: "varchar", length: 32 })
  direction!: FinanceDirection;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: "text", nullable: true })
  note!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

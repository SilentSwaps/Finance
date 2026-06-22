import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TxnType } from '../common/enums';
import { bigintTransformer } from '../common/transformers';

/** Sjabloon dat maandelijks een transactie genereert. */
@Entity('recurring_transactions')
export class RecurringTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: TxnType })
  type: TxnType;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: number;

  @Column({ name: 'day_of_month', type: 'int' })
  dayOfMonth: number; // 1–28

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  categoryId: string | null;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @Column({ name: 'counter_account_id', type: 'uuid', nullable: true })
  counterAccountId: string | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate: string | null;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate: string | null;

  @Column({ default: true })
  active: boolean;

  // Laatst gegenereerde maand (YYYY-MM); voorkomt dubbele generatie.
  @Column({ name: 'last_generated_month', type: 'varchar', length: 7, nullable: true })
  lastGeneratedMonth: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

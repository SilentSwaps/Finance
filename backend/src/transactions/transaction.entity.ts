import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TxnType } from '../common/enums';
import { bigintTransformer } from '../common/transformers';
import { Account } from '../accounts/account.entity';
import { Category } from '../categories/category.entity';
import { RecurringTransaction } from '../recurring/recurring.entity';

@Entity('transactions')
// INCOME/EXPENSE hebben een categorie en geen tegenrekening;
// TRANSFER heeft geen categorie maar wel een (afwijkende) tegenrekening.
@Check(`amount > 0`)
@Check(`
  (type IN ('INCOME','EXPENSE') AND category_id IS NOT NULL AND counter_account_id IS NULL)
  OR
  (type = 'TRANSFER' AND category_id IS NULL AND counter_account_id IS NOT NULL
     AND counter_account_id <> account_id)
`)
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: TxnType })
  type: TxnType;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: number; // centen, altijd positief

  @Index()
  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Index()
  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  categoryId: string | null;

  @Index()
  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @Column({ name: 'counter_account_id', type: 'uuid', nullable: true })
  counterAccountId: string | null;

  // Gezet als deze transactie uit een terugkerend sjabloon is gegenereerd.
  @Index()
  @Column({ name: 'recurring_id', type: 'uuid', nullable: true })
  recurringId: string | null;

  // Stabiele sleutel van een geïmporteerde bankregel (dedup bij CSV-import).
  @Index()
  @Column({ name: 'external_ref', type: 'varchar', length: 64, nullable: true })
  externalRef: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Category, (c) => c.transactions, { nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: Category | null;

  @ManyToOne(() => Account, (a) => a.transactions)
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @ManyToOne(() => Account, (a) => a.counterTransactions, { nullable: true })
  @JoinColumn({ name: 'counter_account_id' })
  counterAccount: Account | null;

  // Sjabloon verwijderen laat de transactie staan; alleen de link wordt NULL.
  @ManyToOne(() => RecurringTransaction, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'recurring_id' })
  recurring: RecurringTransaction | null;
}

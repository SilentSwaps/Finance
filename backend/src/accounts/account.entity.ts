import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AccountType } from '../common/enums';
import { bigintTransformer } from '../common/transformers';
import { Transaction } from '../transactions/transaction.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: AccountType })
  type: AccountType;

  @Column({
    name: 'opening_balance',
    type: 'bigint',
    default: 0,
    transformer: bigintTransformer,
  })
  openingBalance: number;

  @Column({ type: 'char', length: 3, default: 'EUR' })
  currency: string;

  @Column({ default: false })
  archived: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => Transaction, (t) => t.account)
  transactions: Transaction[];

  @OneToMany(() => Transaction, (t) => t.counterAccount)
  counterTransactions: Transaction[];
}

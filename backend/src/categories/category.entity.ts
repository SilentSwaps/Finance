import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CategoryKind } from '../common/enums';
import { Transaction } from '../transactions/transaction.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: CategoryKind })
  kind: CategoryKind;

  @Column({ type: 'text', nullable: true })
  color: string | null;

  @Column({ default: false })
  archived: boolean;

  @OneToMany(() => Transaction, (t) => t.category)
  transactions: Transaction[];
}

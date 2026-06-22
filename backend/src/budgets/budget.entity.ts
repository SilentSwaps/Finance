import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { bigintTransformer } from '../common/transformers';
import { Category } from '../categories/category.entity';

/** Maandbudget per categorie (geldt elke maand). */
@Entity('budgets')
@Unique(['categoryId'])
export class Budget {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId: string;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: number; // maandbedrag in centen

  @ManyToOne(() => Category)
  @JoinColumn({ name: 'category_id' })
  category: Category;
}

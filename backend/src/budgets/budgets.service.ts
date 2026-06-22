import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Budget } from './budget.entity';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';

export interface BudgetStatus {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  spent: number;
  remaining: number;
  exceeded: boolean;
}

@Injectable()
export class BudgetsService {
  constructor(
    @InjectRepository(Budget)
    private readonly repo: Repository<Budget>,
  ) {}

  async create(dto: CreateBudgetDto): Promise<Budget> {
    const existing = await this.repo.findOne({ where: { categoryId: dto.categoryId } });
    if (existing) throw new BadRequestException('Er bestaat al een budget voor deze categorie');
    return this.repo.save(this.repo.create(dto));
  }

  findAll(): Promise<Budget[]> {
    return this.repo.find({ relations: { category: true } });
  }

  async update(id: string, dto: UpdateBudgetDto): Promise<Budget> {
    const budget = await this.repo.findOne({ where: { id } });
    if (!budget) throw new NotFoundException(`Budget ${id} niet gevonden`);
    budget.amount = dto.amount;
    return this.repo.save(budget);
  }

  async remove(id: string): Promise<void> {
    const res = await this.repo.delete(id);
    if (!res.affected) throw new NotFoundException(`Budget ${id} niet gevonden`);
  }

  /** Besteed vs budget voor een gegeven maand (YYYY-MM). */
  async status(month: string): Promise<BudgetStatus[]> {
    const rows: Array<{
      budget_id: string;
      category_id: string;
      category_name: string;
      amount: string;
      spent: string;
    }> = await this.repo.query(
      `
      SELECT b.id AS budget_id, b.category_id, c.name AS category_name, b.amount,
             COALESCE((
               SELECT SUM(t.amount) FROM transactions t
               WHERE t.category_id = b.category_id
                 AND t.type = 'EXPENSE'
                 AND to_char(t.date, 'YYYY-MM') = $1
             ), 0) AS spent
      FROM budgets b
      JOIN categories c ON c.id = b.category_id
      ORDER BY c.name
    `,
      [month],
    );

    return rows.map((r) => {
      const amount = Number(r.amount);
      const spent = Number(r.spent);
      return {
        budgetId: r.budget_id,
        categoryId: r.category_id,
        categoryName: r.category_name,
        amount,
        spent,
        remaining: amount - spent,
        exceeded: spent > amount,
      };
    });
  }
}

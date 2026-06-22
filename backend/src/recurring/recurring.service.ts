import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RecurringTransaction } from './recurring.entity';
import { CreateRecurringDto } from './dto/create-recurring.dto';
import { UpdateRecurringDto } from './dto/update-recurring.dto';
import { assertTxnShape } from '../common/txn-validation';
import { monthsToGenerate } from '../common/recurring-schedule';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class RecurringService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Recurring');

  constructor(
    @InjectRepository(RecurringTransaction)
    private readonly repo: Repository<RecurringTransaction>,
    private readonly transactions: TransactionsService,
  ) {}

  // Inhaalslag bij opstart: genereer openstaande transacties.
  async onApplicationBootstrap() {
    try {
      const { generated } = await this.generateDue();
      if (generated) this.logger.log(`${generated} terugkerende transactie(s) gegenereerd bij opstart`);
    } catch (e) {
      this.logger.error(`Generatie bij opstart mislukt: ${(e as Error).message}`);
    }
  }

  create(dto: CreateRecurringDto): Promise<RecurringTransaction> {
    assertTxnShape(dto);
    const tpl = this.repo.create({
      ...dto,
      description: dto.description ?? null,
      categoryId: dto.categoryId ?? null,
      counterAccountId: dto.counterAccountId ?? null,
      startDate: dto.startDate ?? null,
      endDate: dto.endDate ?? null,
    });
    return this.repo.save(tpl);
  }

  findAll(): Promise<RecurringTransaction[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async update(id: string, dto: UpdateRecurringDto): Promise<RecurringTransaction> {
    const tpl = await this.repo.findOne({ where: { id } });
    if (!tpl) throw new NotFoundException(`Sjabloon ${id} niet gevonden`);
    Object.assign(tpl, dto);
    assertTxnShape(tpl);
    return this.repo.save(tpl);
  }

  async remove(id: string): Promise<void> {
    const res = await this.repo.delete(id);
    if (!res.affected) throw new NotFoundException(`Sjabloon ${id} niet gevonden`);
  }

  /** Genereer alle openstaande transacties t/m de huidige maand. */
  async generateDue(): Promise<{ generated: number }> {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const templates = await this.repo.find({ where: { active: true } });

    let generated = 0;
    for (const tpl of templates) {
      const months = monthsToGenerate(tpl, currentMonth);
      for (const m of months) {
        await this.transactions.create({
          type: tpl.type,
          amount: tpl.amount,
          date: `${m}-${String(tpl.dayOfMonth).padStart(2, '0')}`,
          description: tpl.description ?? undefined,
          accountId: tpl.accountId,
          categoryId: tpl.categoryId ?? undefined,
          counterAccountId: tpl.counterAccountId ?? undefined,
        });
        generated++;
      }
      if (months.length) {
        tpl.lastGeneratedMonth = months[months.length - 1];
        await this.repo.save(tpl);
      }
    }
    return { generated };
  }
}

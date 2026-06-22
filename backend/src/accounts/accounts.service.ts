import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from './account.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

export type AccountWithBalance = Account & { currentBalance: number };

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly repo: Repository<Account>,
  ) {}

  async create(dto: CreateAccountDto): Promise<AccountWithBalance> {
    const account = this.repo.create({
      name: dto.name,
      type: dto.type,
      openingBalance: dto.openingBalance ?? 0,
      currency: dto.currency ?? 'EUR',
    });
    const saved = await this.repo.save(account);
    return { ...saved, currentBalance: saved.openingBalance };
  }

  async findAll(): Promise<AccountWithBalance[]> {
    const accounts = await this.repo.find({ order: { createdAt: 'ASC' } });
    const balances = await this.balanceMap();
    return accounts.map((a) => ({
      ...a,
      currentBalance: balances.get(a.id) ?? a.openingBalance,
    }));
  }

  async findOne(id: string): Promise<AccountWithBalance> {
    const account = await this.repo.findOne({ where: { id } });
    if (!account) throw new NotFoundException(`Rekening ${id} niet gevonden`);
    const balances = await this.balanceMap();
    return { ...account, currentBalance: balances.get(id) ?? account.openingBalance };
  }

  async update(id: string, dto: UpdateAccountDto): Promise<AccountWithBalance> {
    const account = await this.repo.findOne({ where: { id } });
    if (!account) throw new NotFoundException(`Rekening ${id} niet gevonden`);
    Object.assign(account, dto);
    await this.repo.save(account);
    return this.findOne(id);
  }

  /**
   * Actueel saldo per rekening:
   *   beginsaldo
   *   + som transactieregels op deze rekening (INCOME +, EXPENSE/TRANSFER -)
   *   + som inkomende transfers (counter_account_id = rekening)
   */
  private async balanceMap(): Promise<Map<string, number>> {
    const rows: Array<{ id: string; balance: string }> = await this.repo.query(`
      SELECT a.id,
        a.opening_balance
        + COALESCE((
            SELECT SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE -t.amount END)
            FROM transactions t WHERE t.account_id = a.id
          ), 0)
        + COALESCE((
            SELECT SUM(t.amount)
            FROM transactions t
            WHERE t.counter_account_id = a.id AND t.type = 'TRANSFER'
          ), 0) AS balance
      FROM accounts a
    `);
    return new Map(rows.map((r) => [r.id, Number(r.balance)]));
  }
}

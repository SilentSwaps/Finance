import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Transaction } from './transaction.entity';
import { TxnType } from '../common/enums';
import { assertTxnShape } from '../common/txn-validation';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly repo: Repository<Transaction>,
  ) {}

  async create(dto: CreateTransactionDto): Promise<Transaction> {
    assertTxnShape(dto);
    const txn = this.repo.create({
      type: dto.type,
      amount: dto.amount,
      date: dto.date,
      description: dto.description ?? null,
      categoryId: dto.categoryId ?? null,
      accountId: dto.accountId,
      counterAccountId: dto.counterAccountId ?? null,
    });
    return this.repo.save(txn);
  }

  findAll(q: QueryTransactionsDto): Promise<Transaction[]> {
    const where: FindOptionsWhere<Transaction> = {};
    if (q.type) where.type = q.type;
    if (q.categoryId) where.categoryId = q.categoryId;
    if (q.accountId) where.accountId = q.accountId;
    if (q.from && q.to) where.date = Between(q.from, q.to);
    else if (q.from) where.date = MoreThanOrEqual(q.from);
    else if (q.to) where.date = LessThanOrEqual(q.to);

    return this.repo.find({
      where,
      order: { date: 'DESC', createdAt: 'DESC' },
      relations: { category: true, account: true, counterAccount: true },
    });
  }

  async update(id: string, dto: UpdateTransactionDto): Promise<Transaction> {
    const txn = await this.repo.findOne({ where: { id } });
    if (!txn) throw new NotFoundException(`Transactie ${id} niet gevonden`);
    const merged = { ...txn, ...dto } as CreateTransactionDto;
    assertTxnShape(merged);
    Object.assign(txn, dto);
    // Houd nullable velden consistent met het type.
    if (txn.type === TxnType.TRANSFER) txn.categoryId = null;
    else txn.counterAccountId = null;
    return this.repo.save(txn);
  }

  async remove(id: string): Promise<void> {
    const res = await this.repo.delete(id);
    if (!res.affected) throw new NotFoundException(`Transactie ${id} niet gevonden`);
  }
}

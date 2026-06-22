import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { TransactionsService } from './transactions.service';
import { Transaction } from './transaction.entity';
import { TxnType } from '../common/enums';

// Minimale repo-mock: create geeft het object terug, save resolve't het.
function mockRepo(): Repository<Transaction> {
  return {
    create: (x: Partial<Transaction>) => x,
    save: async (x: Transaction) => ({ ...x, id: 'txn_1' }),
  } as unknown as Repository<Transaction>;
}

describe('TransactionsService — validateShape (via create)', () => {
  let service: TransactionsService;

  beforeEach(() => {
    service = new TransactionsService(mockRepo());
  });

  const base = { amount: 1000, date: '2026-06-22', accountId: 'acc_1' };

  it('weigert EXPENSE zonder categoryId', async () => {
    await expect(service.create({ ...base, type: TxnType.EXPENSE } as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('weigert EXPENSE met counterAccountId', async () => {
    await expect(
      service.create({ ...base, type: TxnType.EXPENSE, categoryId: 'cat_1', counterAccountId: 'acc_2' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('weigert TRANSFER zonder counterAccountId', async () => {
    await expect(service.create({ ...base, type: TxnType.TRANSFER } as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('weigert TRANSFER naar dezelfde rekening', async () => {
    await expect(
      service.create({ ...base, type: TxnType.TRANSFER, counterAccountId: 'acc_1' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('weigert TRANSFER met categoryId', async () => {
    await expect(
      service.create({ ...base, type: TxnType.TRANSFER, counterAccountId: 'acc_2', categoryId: 'cat_1' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepteert een geldige EXPENSE', async () => {
    const txn = await service.create({ ...base, type: TxnType.EXPENSE, categoryId: 'cat_1' } as any);
    expect(txn.type).toBe(TxnType.EXPENSE);
    expect(txn.categoryId).toBe('cat_1');
  });

  it('accepteert een geldige TRANSFER', async () => {
    const txn = await service.create({ ...base, type: TxnType.TRANSFER, counterAccountId: 'acc_2' } as any);
    expect(txn.type).toBe(TxnType.TRANSFER);
    expect(txn.counterAccountId).toBe('acc_2');
  });
});

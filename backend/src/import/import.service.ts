import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';
import { Account } from '../accounts/account.entity';
import { TransactionsService } from '../transactions/transactions.service';
import { TxnType } from '../common/enums';
import { parseSnsCsv } from '../common/sns-csv';
import { CommitImportDto } from './dto/commit-import.dto';

export interface PreviewRow {
  index: number;
  date: string;
  amountCents: number; // ondertekend
  type: TxnType;
  description: string;
  merchant: string;
  externalRef: string;
  alreadyExists: boolean;
}

export interface ImportPreview {
  period: { from: string; to: string } | null;
  rows: PreviewRow[];
  systemOnly: Array<{
    id: string;
    date: string;
    amount: number;
    type: TxnType;
    description: string | null;
  }>;
}

@Injectable()
export class ImportService {
  constructor(
    private readonly transactions: TransactionsService,
    @InjectRepository(Transaction)
    private readonly txnRepo: Repository<Transaction>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  private signed(t: Transaction): number {
    return t.type === TxnType.EXPENSE ? -t.amount : t.amount;
  }

  async preview(accountId: string, csv: string): Promise<ImportPreview> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) throw new NotFoundException(`Rekening ${accountId} niet gevonden`);

    const parsed = parseSnsCsv(csv);
    if (!parsed.length) return { period: null, rows: [], systemOnly: [] };

    const dates = parsed.map((r) => r.date).sort();
    const from = dates[0];
    const to = dates[dates.length - 1];

    const existing = await this.txnRepo.find({
      where: { accountId, date: Between(from, to) },
    });

    // Match elke CSV-regel aan een bestaande transactie (ref-match, anders datum+bedrag).
    const matched = new Set<string>();
    const rows: PreviewRow[] = parsed.map((r, index) => {
      let hit = existing.find(
        (t) => t.externalRef && t.externalRef === r.externalRef && !matched.has(t.id),
      );
      if (!hit) {
        hit = existing.find(
          (t) => !matched.has(t.id) && t.date === r.date && this.signed(t) === r.amountCents,
        );
      }
      if (hit) matched.add(hit.id);
      return {
        index,
        date: r.date,
        amountCents: r.amountCents,
        type: r.type,
        description: r.description,
        merchant: r.merchant,
        externalRef: r.externalRef,
        alreadyExists: !!hit,
      };
    });

    const systemOnly = existing
      .filter((t) => !matched.has(t.id))
      .map((t) => ({
        id: t.id,
        date: t.date,
        amount: t.amount,
        type: t.type,
        description: t.description,
      }));

    return { period: { from, to }, rows, systemOnly };
  }

  async commit(dto: CommitImportDto): Promise<{ created: number; skipped: number }> {
    const account = await this.accountRepo.findOne({ where: { id: dto.accountId } });
    if (!account) throw new NotFoundException(`Rekening ${dto.accountId} niet gevonden`);

    const refs = dto.rows.map((r) => r.externalRef).filter(Boolean);
    const seen = await this.transactions.existingExternalRefs(refs);

    let created = 0;
    let skipped = 0;
    for (const r of dto.rows) {
      if (r.externalRef && seen.has(r.externalRef)) {
        skipped++;
        continue;
      }
      await this.transactions.create(
        {
          type: r.type,
          amount: r.amount,
          date: r.date,
          description: r.description,
          accountId: dto.accountId,
          categoryId: r.categoryId,
        },
        { externalRef: r.externalRef },
      );
      if (r.externalRef) seen.add(r.externalRef);
      created++;
    }
    return { created, skipped };
  }
}

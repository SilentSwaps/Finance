import { BadRequestException } from '@nestjs/common';
import { TxnType } from './enums';

/**
 * Bewaakt de samenhang tussen type, categorie en (tegen)rekening.
 * Gedeeld door transactions en recurring-transactions.
 */
export function assertTxnShape(t: {
  type: TxnType;
  categoryId?: string | null;
  accountId: string;
  counterAccountId?: string | null;
}): void {
  if (t.type === TxnType.TRANSFER) {
    if (!t.counterAccountId) {
      throw new BadRequestException('TRANSFER vereist een counterAccountId');
    }
    if (t.counterAccountId === t.accountId) {
      throw new BadRequestException('Bron- en doelrekening mogen niet gelijk zijn');
    }
    if (t.categoryId) {
      throw new BadRequestException('TRANSFER mag geen categorie hebben');
    }
  } else {
    if (!t.categoryId) {
      throw new BadRequestException(`${t.type} vereist een categoryId`);
    }
    if (t.counterAccountId) {
      throw new BadRequestException(`${t.type} mag geen counterAccountId hebben`);
    }
  }
}

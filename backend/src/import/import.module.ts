import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from '../transactions/transaction.entity';
import { Account } from '../accounts/account.entity';
import { TransactionsModule } from '../transactions/transactions.module';
import { ImportService } from './import.service';
import { ImportController } from './import.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, Account]), TransactionsModule],
  controllers: [ImportController],
  providers: [ImportService],
})
export class ImportModule {}

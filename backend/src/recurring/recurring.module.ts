import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecurringTransaction } from './recurring.entity';
import { RecurringService } from './recurring.service';
import { RecurringController } from './recurring.controller';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [TypeOrmModule.forFeature([RecurringTransaction]), TransactionsModule],
  controllers: [RecurringController],
  providers: [RecurringService],
})
export class RecurringModule {}

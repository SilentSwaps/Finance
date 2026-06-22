import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source';
import { AccountsModule } from './accounts/accounts.module';
import { CategoriesModule } from './categories/categories.module';
import { TransactionsModule } from './transactions/transactions.module';
import { ReportsModule } from './reports/reports.module';
import { RecurringModule } from './recurring/recurring.module';
import { BudgetsModule } from './budgets/budgets.module';
import { ImportModule } from './import/import.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      ...dataSourceOptions,
      // Draai openstaande migraties automatisch bij opstart (geen synchronize).
      migrationsRun: true,
    }),
    AccountsModule,
    CategoriesModule,
    TransactionsModule,
    ReportsModule,
    RecurringModule,
    BudgetsModule,
    ImportModule,
    AuthModule,
  ],
})
export class AppModule {}

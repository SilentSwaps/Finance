import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { TxnType } from '../../common/enums';

export class CreateTransactionDto {
  @ApiProperty({ enum: TxnType })
  @IsEnum(TxnType)
  type: TxnType;

  @ApiProperty({ description: 'Bedrag in centen, > 0' })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiProperty({ example: '2026-06-22', description: 'Datum (YYYY-MM-DD)' })
  @IsISO8601()
  date: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Verplicht bij INCOME/EXPENSE' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ description: 'Geraakte rekening (bron bij EXPENSE/TRANSFER, doel bij INCOME)' })
  @IsUUID()
  accountId: string;

  @ApiPropertyOptional({ description: 'Doelrekening, alleen bij TRANSFER' })
  @IsOptional()
  @IsUUID()
  counterAccountId?: string;
}

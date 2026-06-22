import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { TxnType } from '../../common/enums';

export class CreateRecurringDto {
  @ApiProperty({ enum: TxnType })
  @IsEnum(TxnType)
  type: TxnType;

  @ApiProperty({ description: 'Bedrag in centen, > 0' })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiProperty({ description: 'Dag van de maand (1–28)', example: 1 })
  @IsInt()
  @Min(1)
  @Max(28)
  dayOfMonth: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Verplicht bij INCOME/EXPENSE' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty()
  @IsUUID()
  accountId: string;

  @ApiPropertyOptional({ description: 'Alleen bij TRANSFER' })
  @IsOptional()
  @IsUUID()
  counterAccountId?: string;

  @ApiPropertyOptional({ description: 'Vanaf welke maand genereren (YYYY-MM-DD)' })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Tot en met welke maand (YYYY-MM-DD)' })
  @IsOptional()
  @IsISO8601()
  endDate?: string;
}

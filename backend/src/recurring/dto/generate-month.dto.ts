import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class GenerateMonthDto {
  @ApiProperty({ example: '2026-06', description: 'Maand (YYYY-MM)' })
  @Matches(/^\d{4}-\d{2}$/, { message: 'month moet YYYY-MM zijn' })
  month: string;
}

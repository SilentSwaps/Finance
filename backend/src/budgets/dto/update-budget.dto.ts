import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class UpdateBudgetDto {
  @ApiProperty({ description: 'Maandbudget in centen' })
  @IsInt()
  @Min(1)
  amount: number;
}

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { TxnType } from '../../common/enums';

export class CommitRowDto {
  @ApiProperty({ enum: [TxnType.INCOME, TxnType.EXPENSE] })
  @IsEnum(TxnType)
  type: TxnType;

  @ApiProperty({ description: 'Bedrag in centen, > 0' })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiProperty({ example: '2026-05-01' })
  @IsISO8601()
  date: string;

  @ApiProperty()
  @IsUUID()
  categoryId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Stabiele sleutel van de bankregel (dedup)' })
  @IsString()
  externalRef: string;
}

export class CommitImportDto {
  @ApiProperty()
  @IsUUID()
  accountId: string;

  @ApiProperty({ type: [CommitRowDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommitRowDto)
  rows: CommitRowDto[];
}

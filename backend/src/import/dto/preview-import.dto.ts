import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MinLength } from 'class-validator';

export class PreviewImportDto {
  @ApiProperty({ description: 'Doelrekening voor de import' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ description: 'Volledige CSV-inhoud (SNS-formaat)' })
  @IsString()
  @MinLength(1)
  csv: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { CategoryKind } from '../../common/enums';

export class CreateCategoryDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ enum: CategoryKind })
  @IsEnum(CategoryKind)
  kind: CategoryKind;

  @ApiPropertyOptional({ description: 'Hex-kleur voor de UI' })
  @IsOptional()
  @IsString()
  color?: string;
}

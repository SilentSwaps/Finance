import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ImportService } from './import.service';
import { PreviewImportDto } from './dto/preview-import.dto';
import { CommitImportDto } from './dto/commit-import.dto';

@ApiTags('import')
@Controller('import')
export class ImportController {
  constructor(private readonly service: ImportService) {}

  @Post('preview')
  preview(@Body() dto: PreviewImportDto) {
    return this.service.preview(dto.accountId, dto.csv);
  }

  @Post('commit')
  commit(@Body() dto: CommitImportDto) {
    return this.service.commit(dto);
  }
}

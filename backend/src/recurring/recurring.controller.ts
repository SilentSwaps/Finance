import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RecurringService } from './recurring.service';
import { CreateRecurringDto } from './dto/create-recurring.dto';
import { UpdateRecurringDto } from './dto/update-recurring.dto';
import { GenerateMonthDto } from './dto/generate-month.dto';

@ApiTags('recurring')
@Controller('recurring')
export class RecurringController {
  constructor(private readonly service: RecurringService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Post()
  create(@Body() dto: CreateRecurringDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateRecurringDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  // Handmatig: genereer openstaande transacties nu.
  @Post('run')
  run() {
    return this.service.generateDue();
  }

  // Handmatig één maand (opnieuw) aanmaken voor dit sjabloon.
  @Post(':id/generate')
  generateMonth(@Param('id') id: string, @Body() dto: GenerateMonthDto) {
    return this.service.generateMonth(id, dto.month);
  }
}

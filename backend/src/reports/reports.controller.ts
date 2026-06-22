import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('monthly')
  @ApiQuery({ name: 'year', required: false, example: 2026 })
  monthly(@Query('year') year?: string) {
    const y = year ? Number(year) : new Date().getFullYear();
    return this.service.monthly(y);
  }

  @Get('by-category')
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  byCategory(@Query('from') from?: string, @Query('to') to?: string) {
    return this.service.byCategory(from, to);
  }

  @Get('category-matrix')
  @ApiQuery({ name: 'year', required: false, example: 2026 })
  categoryMatrix(@Query('year') year?: string) {
    return this.service.categoryMatrix(year ? Number(year) : new Date().getFullYear());
  }

  @Get('forecast')
  @ApiQuery({ name: 'horizonMonths', required: false, example: 12 })
  @ApiQuery({ name: 'lookbackMonths', required: false, example: 3 })
  forecast(
    @Query('horizonMonths') horizonMonths?: string,
    @Query('lookbackMonths') lookbackMonths?: string,
  ) {
    return this.service.forecast(
      horizonMonths ? Number(horizonMonths) : 12,
      lookbackMonths ? Number(lookbackMonths) : 3,
    );
  }
}

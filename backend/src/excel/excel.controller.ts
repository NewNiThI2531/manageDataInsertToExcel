import { Controller, Get, Post, Body, Delete, Param, ParseIntPipe, Query, Patch, BadRequestException } from '@nestjs/common';
import { ExcelService } from './excel.service';

@Controller('excel')
export class ExcelController {
  constructor(private readonly service: ExcelService) {}

  @Get()
  getAll(
    @Query('q') q?: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.service.findAll({ q, includeDeleted: String(includeDeleted).toLowerCase() === 'true' });
  }

  @Post()
  create(@Body() body: any) {
    // ตรวจเบื้องต้น
    if (body.phone && !/^\d{10}$/.test(body.phone)) throw new BadRequestException('phone ต้องมี 10 หลัก');
    if (body.citizenId && !/^\d{13}$/.test(body.citizenId)) throw new BadRequestException('citizenId ต้องมี 13 หลัก');
    return this.service.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    if (body.phone && !/^\d{10}$/.test(body.phone)) throw new BadRequestException('phone ต้องมี 10 หลัก');
    if (body.citizenId && !/^\d{13}$/.test(body.citizenId)) throw new BadRequestException('citizenId ต้องมี 13 หลัก');
    return this.service.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.softDelete(id);
  }

  @Patch(':id/restore')
  restore(@Param('id', ParseIntPipe) id: number) {
    return this.service.restore(id);
  }
}

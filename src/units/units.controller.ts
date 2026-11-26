// CHANGED: added Query
import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { UnitsService } from './units.services';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('units')
export class UnitsController {
  constructor(private unitsService: UnitsService) {}

  // Get all users (protected)
   // Get all units (protected)
  @UseGuards(JwtAuthGuard)
  @Get()
  // CHANGED: reads an optional ?landlord_id= from the URL
  async getAll(@Query('landlord_id') landlord_id?: string) {
    return this.unitsService.getAll(landlord_id ? +landlord_id : undefined);
  }

  // // Get single user by id (protected)
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.unitsService.findById(+id);
  }  

  // Create user (open - for demo)
  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() body: {unit_number: string; bedrooms: string; bathrooms:string; rent_amount:string; statusx:string; property_id: string}) {
    return this.unitsService.createUnits(body.unit_number, body.bedrooms, body.bathrooms, body.rent_amount, body.statusx, body.property_id);
  }

  // // Update user (protected)
  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.unitsService.updateUnits(+id, body);
  }

  // // Delete user (protected)
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.unitsService.deleteUnits(+id);
  }
}
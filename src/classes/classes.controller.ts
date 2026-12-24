import {
  Body,
  Controller,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from '../users/user.schema.js';
import type { UserView } from '../users/user.types.js';
import { ClassResponseDto } from './dto/class-response.dto.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';
import { ClassesService } from './classes.service.js';

@ApiTags('classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TRAINER)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @ApiCreatedResponse({ type: ClassResponseDto })
  async create(
    @CurrentUser() trainer: UserView,
    @Body() body: CreateClassDto,
  ): Promise<ClassResponseDto> {
    const classView = await this.classesService.create(trainer.id, body);
    return ClassResponseDto.fromClass(classView);
  }

  @Patch(':classId')
  @ApiOkResponse({ type: ClassResponseDto })
  async update(
    @CurrentUser() trainer: UserView,
    @Param('classId') classId: string,
    @Body() body: UpdateClassDto,
  ): Promise<ClassResponseDto> {
    const classView = await this.classesService.updateOwned(
      classId,
      trainer.id,
      body,
    );
    return ClassResponseDto.fromClass(classView);
  }
}

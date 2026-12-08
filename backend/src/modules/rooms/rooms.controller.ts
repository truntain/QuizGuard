import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import { AttemptsService } from '../attempts/attempts.service';
import { CreateRoomDto } from './dto/create-room.dto';
import {
  ExtendRoomDto,
  JoinRoomDto,
  UpdateRoomDto,
} from './dto/update-room.dto';
import { RoomsService } from './rooms.service';

@ApiTags('Rooms')
@ApiBearerAuth()
@Controller('rooms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly attemptsService: AttemptsService,
  ) {}

  @Get()
  @Roles(UserRole.teacher, UserRole.admin)
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.roomsService.findAll(user);
  }

  @Post()
  @Roles(UserRole.teacher, UserRole.admin)
  create(@Body() dto: CreateRoomDto, @CurrentUser() user: AuthenticatedUser) {
    return this.roomsService.create(dto, user);
  }

  @Post('join')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.student)
  joinByPin(
    @Body() dto: JoinRoomDto,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    return this.roomsService.joinByPin(dto, student);
  }

  @Get(':id')
  @Roles(UserRole.teacher, UserRole.admin)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roomsService.findOne(id, user);
  }

  @Put(':id')
  @Roles(UserRole.teacher, UserRole.admin)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoomDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roomsService.update(id, dto, user);
  }

  @Post(':id/open')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  openRoom(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roomsService.openRoom(id, user);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  closeRoom(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.attemptsService.closeRoomAndAutoSubmit(id, user);
  }

  @Post(':id/extend')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  extendRoom(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ExtendRoomDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roomsService.extendRoom(id, dto, user);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  publishRoom(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.roomsService.publishRoom(id, user);
  }
}

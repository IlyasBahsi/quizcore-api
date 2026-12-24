import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { UserView } from '../users/user.types.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({ type: UserResponseDto })
  async register(@Body() body: RegisterDto): Promise<UserResponseDto> {
    const user = await this.authService.register(body);
    return UserResponseDto.fromUser(user);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  async login(@Body() body: LoginDto): Promise<AuthResponseDto> {
    const result = await this.authService.login(body);
    return Object.assign(new AuthResponseDto(), {
      ...result,
      user: UserResponseDto.fromUser(result.user),
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserResponseDto })
  getCurrentUser(@CurrentUser() user: UserView): UserResponseDto {
    return UserResponseDto.fromUser(user);
  }
}

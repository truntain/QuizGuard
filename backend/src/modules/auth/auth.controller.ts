import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import {
  CurrentUser,
  JwtAuthGuard,
  type AuthenticatedUser,
} from '../../common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_COOKIE_NAME = 'refresh_token';
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getRefreshCookieOptions(): CookieOptions {
    const isProduction = process.env.NODE_ENV === 'production';
    const rawSameSite = process.env.COOKIE_SAME_SITE?.toLowerCase();
    const sameSite: 'lax' | 'strict' | 'none' =
      rawSameSite === 'none' || rawSameSite === 'strict' || rawSameSite === 'lax'
        ? rawSameSite
        : isProduction
          ? 'none'
          : 'lax';

    return {
      httpOnly: true,
      sameSite,
      secure: isProduction || sameSite === 'none',
      path: '/api/auth',
      maxAge: REFRESH_COOKIE_MAX_AGE,
    };
  }

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto);
    if (result.refreshToken) {
      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        this.getRefreshCookieOptions(),
      );
    }

    return {
      message: result.message,
      user: result.user,
      ...(result.accessToken ? { accessToken: result.accessToken } : {}),
    };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } =
      await this.authService.login(dto);

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      this.getRefreshCookieOptions(),
    );

    return { user, accessToken };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = (req.cookies as Record<string, string | undefined>)?.[
      REFRESH_COOKIE_NAME
    ];
    const { user, accessToken, refreshToken } =
      await this.authService.refresh(token);

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      this.getRefreshCookieOptions(),
    );

    return { user, accessToken };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies as Record<string, string | undefined>)?.[
      REFRESH_COOKIE_NAME
    ];
    const result = await this.authService.logout(token);
    const { maxAge: _maxAge, ...clearOptions } = this.getRefreshCookieOptions();
    void _maxAge;
    res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
    return result;
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }
}

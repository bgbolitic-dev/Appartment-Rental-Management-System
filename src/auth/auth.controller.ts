// CHANGED: added BadRequestException
import { Controller, Post, Body, UseGuards, Request, Get, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.services';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService, private usersService: UsersService) {}

    @Post('register')
  // CHANGED: body now also has a role
  async register(@Body() body: { username: string; password: string; role: string }) {
    // CHANGED: only the two roles of your system are allowed
    if (body.role !== 'landlord' && body.role !== 'tenant') {
      throw new BadRequestException('Role must be landlord or tenant');
    }
    // CHANGED: the role is passed as the 3rd argument (createUser already supports it)
    return this.usersService.createUser(body.username, body.password, body.role);
  }

  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    const user = await this.authService.validateUser(body.username, body.password);
    if (!user) return { error: 'Invalid credentials' };
    return this.authService.login(user);
  }

  @Post('logout')
  async logout(@Body() body: { userId: number }) {
    return this.authService.logout(body.userId);
  }

  @Post('refresh')
  async refresh(@Body() body: { refreshToken: string }) {
    return this.authService.refreshTokens(body.refreshToken);
  }
}
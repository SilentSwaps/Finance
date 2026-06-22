import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // Single-user login: vergelijk met de credentials uit de omgeving.
  async login(username: string, password: string) {
    const expectedUser = this.config.get<string>('APP_USERNAME', 'admin');
    const expectedPass = this.config.get<string>('APP_PASSWORD', 'finance');
    if (username !== expectedUser || password !== expectedPass) {
      throw new UnauthorizedException('Onjuiste inloggegevens');
    }
    const access_token = await this.jwt.signAsync({ sub: username });
    return { access_token, username };
  }
}

import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ originalUrl: string; method: string; headers: { authorization?: string }; user?: { role: string } }>();
    if (request.originalUrl.startsWith('/api/auth/') || request.originalUrl.startsWith('/api/updates/')) return true;
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('Bearer token is required');
    const [header, body, signature] = token.split('.');
    const secret = this.config.get<string>('JWT_SECRET');
    if (!header || !body || !signature || !secret) throw new UnauthorizedException('Invalid token');
    const expected = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) throw new UnauthorizedException('Invalid token');
    let payload: { exp: number; role: string };
    try {
      payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as { exp: number; role: string };
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    if (!payload.exp || payload.exp < Date.now() / 1000) throw new UnauthorizedException('Token expired');
    if (request.originalUrl.startsWith('/api/employees') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) && payload.role !== 'ADMIN') throw new ForbiddenException('Administrator role is required');
    request.user = payload;
    return true;
  }
}

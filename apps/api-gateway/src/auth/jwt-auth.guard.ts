import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

// "." and ".." segments (also percent-encoded or split by a backslash) would be
// resolved by the HTTP client and could reach a different upstream route.
const DOT_SEGMENT = /(^|[/\\]|%2f|%5c)(\.|%2e){1,2}([/\\]|%2f|%5c|$)/i;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ path: string; method: string; headers: { authorization?: string }; user?: { role: string } }>();
    if (DOT_SEGMENT.test(request.path)) throw new BadRequestException('Invalid path');
    // Express matches routes case-insensitively, so compare the same way.
    const path = request.path.toLowerCase();
    if (path.startsWith('/api/auth/') || path.startsWith('/api/updates/')) return true;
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
    if (path.startsWith('/api/employees') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) && payload.role !== 'ADMIN') throw new ForbiddenException('Administrator role is required');
    request.user = payload;
    return true;
  }
}

import { Body, Controller, HttpStatus, Post, Res } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { firstValueFrom } from 'rxjs';

// These routes are public, so only fixed paths may be forwarded: never build
// the upstream URL from the request path here.
@Controller('auth')
export class AuthController {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  login(@Body() body: unknown, @Res() res: Response) {
    return this.forward('login', body, res);
  }

  @Post('bootstrap-admin')
  bootstrapAdmin(@Body() body: unknown, @Res() res: Response) {
    return this.forward('bootstrap-admin', body, res);
  }

  private async forward(
    path: 'login' | 'bootstrap-admin',
    body: unknown,
    res: Response,
  ) {
    const baseUrl = this.config.get<string>(
      'EMPLOYEES_SERVICE_URL',
      'http://localhost:3016',
    );
    try {
      const response = await firstValueFrom(
        this.http.post<unknown>(`${baseUrl}/employees/auth/${path}`, body, {
          validateStatus: () => true,
        }),
      );
      return res.status(response.status).send(response.data);
    } catch {
      return res
        .status(HttpStatus.BAD_GATEWAY)
        .json({ message: 'Authentication service unavailable' });
    }
  }
}

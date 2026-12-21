import { All, Controller, HttpStatus, Req, Res } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

@Controller('auth')
export class AuthController {
  constructor(private readonly http: HttpService, private readonly config: ConfigService) {}
  @All('{*path}')
  async forward(@Req() req: Request, @Res() res: Response) {
    const path = req.originalUrl.replace(/^\/api\/auth\/?/, '');
    const baseUrl = this.config.get<string>('EMPLOYEES_SERVICE_URL', 'http://localhost:3016');
    try {
      const response = await firstValueFrom(this.http.request({ method: req.method, url: `${baseUrl}/employees/auth/${path}`, data: req.body, validateStatus: () => true }));
      return res.status(response.status).send(response.data);
    } catch { return res.status(HttpStatus.BAD_GATEWAY).json({ message: 'Authentication service unavailable' }); }
  }
}

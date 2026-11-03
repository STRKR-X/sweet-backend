import { All, Controller, HttpStatus, Req, Res } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

@Controller('finance')
export class FinanceController {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @All()
  proxyRoot(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  @All('{*path}')
  proxyPath(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  private async forward(req: Request, res: Response) {
    const path = req.originalUrl.replace(/^\/api\/finance\/?/, '');
    const baseUrl = this.configService.get<string>(
      'FINANCE_SERVICE_URL',
      'http://localhost:3014',
    );
    const url = `${baseUrl}/finance${path ? `/${path}` : ''}`;

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          method: req.method,
          url,
          params: req.query,
          data: req.body as unknown,
          validateStatus: () => true,
        }),
      );
      return res.status(response.status).send(response.data);
    } catch {
      return res.status(HttpStatus.BAD_GATEWAY).json({
        message: 'Finance service unavailable',
      });
    }
  }
}

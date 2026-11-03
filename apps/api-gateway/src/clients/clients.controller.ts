import { Controller, All, Req, Res, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios'; // Boshqa service'ga HTTP so'rov yuborish uchun
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express'; // Request va Response larning TS tiplari
import { firstValueFrom } from 'rxjs';

@Controller('clients')
export class ClientsController {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @All() // /api/clients uchun
  async proxyRoot(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  @All('{*path}') // /api/clients/:id lar uchun
  async proxyPath(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  private async forward(req: Request, res: Response) {
    const path = req.originalUrl.replace(/^\/api\/clients\/?/, '');
    const baseUrl = this.configService.get<string>(
      'CLIENTS_SERVICE_URL',
      'http://localhost:3011',
    );
    const url = `${baseUrl}/clients${path ? `/${path}` : ''}`;

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          method: req.method,
          url,
          params: req.query,
          data: req.body,
          validateStatus: () => true,
        }),
      );

      return res.status(response.status).send(response.data);
    } catch {
      return res.status(HttpStatus.BAD_GATEWAY).json({
        message: 'Clients service unavailable',
      });
    }
  }
}

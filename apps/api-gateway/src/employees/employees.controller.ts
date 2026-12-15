import { All, Controller, HttpStatus, Req, Res } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

@Controller('employees')
export class EmployeesController {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @All()
  async proxyRoot(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  @All('{*path}')
  async proxyPath(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res);
  }

  private async forward(req: Request, res: Response) {
    const path = req.originalUrl.replace(/^\/api\/employees\/?/, '');
    const baseUrl = this.configService.get<string>(
      'EMPLOYEES_SERVICE_URL',
      'http://localhost:3016',
    );
    const url = `${baseUrl}/employees${path ? `/${path}` : ''}`;
    const isMultipart = Boolean(req.is('multipart/form-data'));
    const contentType = req.headers['content-type'];

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          method: req.method,
          url,
          params: req.query,
          data: isMultipart ? req : req.body,
          headers: {
            'Content-Type': contentType ?? 'application/json',
            ...(isMultipart && req.headers['content-length']
              ? { 'Content-Length': req.headers['content-length'] }
              : {}),
          },
          validateStatus: () => true,
        }),
      );

      return res.status(response.status).send(response.data);
    } catch {
      return res.status(HttpStatus.BAD_GATEWAY).json({
        message: 'Employees service unavailable',
      });
    }
  }
}

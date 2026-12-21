import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Response } from 'express';

const directory = join(process.cwd(), 'updates');
@Controller('updates')
export class UpdatesController {
  @Get('latest')
  latest(@Res() response: Response) {
    if (!existsSync(join(directory, 'latest.json'))) throw new NotFoundException('Update manifest not found');
    return response.sendFile('latest.json', { root: directory, dotfiles: 'deny' });
  }
  @Get('apk')
  apk(@Res() response: Response) {
    const file = join(directory, 'latest.apk');
    if (!existsSync(file)) throw new NotFoundException('Update APK not found');
    return response.download(file, 'latest.apk');
  }
}

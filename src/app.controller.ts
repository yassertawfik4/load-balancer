import { Controller, Get, Header } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('info')
  @Header('Cache-Control', 'no-store')
  getInfo() {
    return this.appService.getInfo();
  }

  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }
}

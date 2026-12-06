import { Injectable } from '@nestjs/common';
import * as os from 'os';

@Injectable()
export class AppService {
  private readonly startedAt = new Date();
  private requestCount = 0;

  getInfo() {
    this.requestCount += 1;
    return {
      hostname: os.hostname(),
      pid: process.pid,
      requestCount: this.requestCount,
      startedAt: this.startedAt.toISOString(),
      timestamp: new Date().toISOString(),
    };
  }

  getHealth() {
    return { status: 'ok', hostname: os.hostname() };
  }
}

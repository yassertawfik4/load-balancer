import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('info', () => {
    it('should return an object containing a hostname', () => {
      const info = appController.getInfo();
      expect(info).toHaveProperty('hostname');
      expect(typeof info.hostname).toBe('string');
    });
  });

  describe('health', () => {
    it('should return status ok', () => {
      expect(appController.getHealth().status).toBe('ok');
    });
  });
});

import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { config } from './config';

export function configureApp(app: INestApplication): void {
  const express = app as NestExpressApplication;
  // Cloud Run 앞단(구글 프런트엔드) 한 단계만 신뢰 → req.ip = 실제 클라이언트 IP
  express.set('trust proxy', 1);
  express.disable('x-powered-by');
  express.useBodyParser('json', { limit: '100kb' });
  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: config.corsOrigin });
  app.useGlobalFilters(new HttpExceptionFilter());
}

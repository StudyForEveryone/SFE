import type { INestApplication } from '@nestjs/common';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { config } from './config';

export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: config.corsOrigin });
  app.useGlobalFilters(new HttpExceptionFilter());
}

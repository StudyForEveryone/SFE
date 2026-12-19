import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse() as { code?: string; message?: string | string[] } | string;
      const code = (typeof body === 'object' && body.code) || CODE_BY_STATUS[status] || 'ERROR';
      const rawMessage = typeof body === 'object' ? body.message : body;
      const message = Array.isArray(rawMessage) ? rawMessage.join(', ') : (rawMessage ?? exception.message);
      res.status(status).json({ error: { code, message } });
      return;
    }
    this.logger.error(exception);
    res.status(500).json({ error: { code: 'INTERNAL', message: '서버 오류가 발생했어요' } });
  }
}

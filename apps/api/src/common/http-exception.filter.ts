import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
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
    // body-parser 등 미들웨어 오류(잘못된 JSON 400, 너무 큰 본문 413)는 그 상태 코드를 그대로 쓴다.
    const status = (exception as { status?: unknown } | null)?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      res.status(status).json({ error: { code: CODE_BY_STATUS[status] ?? 'BAD_REQUEST', message: '요청을 처리할 수 없어요' } });
      return;
    }
    this.logger.error(exception);
    res.status(500).json({ error: { code: 'INTERNAL', message: '서버 오류가 발생했어요' } });
  }
}

import { HttpException, HttpStatus } from '@nestjs/common';

export class ApiException extends HttpException {
  constructor(status: HttpStatus, code: string, message: string) {
    super({ code, message }, status);
  }
}

export const notFound = (message = '찾을 수 없어요') =>
  new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', message);
export const forbidden = (message = '권한이 없어요') =>
  new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', message);
export const unauthorized = (message = '로그인이 필요해요') =>
  new ApiException(HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED', message);
export const conflict = (code: string, message: string) =>
  new ApiException(HttpStatus.CONFLICT, code, message);
export const badRequest = (code: string, message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, code, message);

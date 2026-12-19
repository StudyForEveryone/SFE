import { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
import { badRequest } from './errors';

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const msg = result.error.issues
        .map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
        .join(', ');
      throw badRequest('VALIDATION_ERROR', msg);
    }
    return result.data;
  }
}

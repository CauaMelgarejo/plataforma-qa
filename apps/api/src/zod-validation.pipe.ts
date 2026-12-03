import {
  type ArgumentMetadata,
  type PipeTransform,
  UnprocessableEntityException,
} from '@nestjs/common';
import { z } from 'zod';

export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, { metatype }: ArgumentMetadata): unknown {
    const schema =
      metatype && 'schema' in metatype ? metatype.schema : undefined;

    if (!(schema instanceof z.ZodType)) {
      return value;
    }

    const result = schema.safeParse(value);

    if (!result.success) {
      throw new UnprocessableEntityException();
    }

    return result.data;
  }
}

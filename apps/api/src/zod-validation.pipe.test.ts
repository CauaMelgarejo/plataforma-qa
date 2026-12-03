import { UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

class ExampleInput {
  static schema = z.strictObject({
    value: z.string().transform((value) => value.trim()),
  });
}

describe('validação centralizada de entradas com schema', () => {
  const pipe = new ZodValidationPipe();
  const metadata = { type: 'body', metatype: ExampleInput } as const;

  it('entrega somente o valor validado e transformado pelo schema do DTO', () => {
    expect(pipe.transform({ value: ' exemplo ' }, metadata)).toEqual({
      value: 'exemplo',
    });
  });

  it('rejeita entrada inválida com a exceção HTTP padronizada', () => {
    expect(() =>
      pipe.transform({ value: 'exemplo', extra: true }, metadata),
    ).toThrow(UnprocessableEntityException);
  });

  it('preserva parâmetros internos e valores primitivos sem schema', () => {
    expect(pipe.transform('id', { type: 'param', metatype: String })).toBe(
      'id',
    );
  });
});

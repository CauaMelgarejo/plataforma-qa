import { describe, expect, it } from 'vitest';
import {
  calculateOutcome,
  checkFinish,
  deadline,
  elapsedMilliseconds,
  validatedPercentage,
} from './execution-rules.js';

describe('Execução manual', () => {
  it('calcula por precedência e nunca aprova passos sem resultado', () => {
    expect(calculateOutcome(['APPROVED', 'PENDING', 'BLOCKED', 'FAILED'])).toBe(
      'FAILED',
    );
    expect(calculateOutcome(['PENDING', 'APPROVED', 'BLOCKED'])).toBe(
      'BLOCKED',
    );
    expect(calculateOutcome(['APPROVED', 'PENDING'])).toBe('PENDING');
    expect(calculateOutcome(['APPROVED'])).toBe('APPROVED');
    expect(calculateOutcome([])).toBe('PENDING');
  });

  it('exige justificativa para override e finalização incompleta', () => {
    expect(() =>
      checkFinish(['FAILED', 'PENDING'], 'FAILED', 'FAILED'),
    ).toThrow();
    expect(() => checkFinish(['FAILED'], 'FAILED', 'APPROVED')).toThrow();
    expect(() =>
      checkFinish(
        ['FAILED', 'PENDING'],
        'FAILED',
        'FAILED',
        'Falha bloqueante',
      ),
    ).not.toThrow();
    expect(() => checkFinish(['BLOCKED'], 'BLOCKED', 'BLOCKED')).not.toThrow();
  });

  it('soma intervalos e limita o último ao instante exato da inatividade', () => {
    const seconds = (value: number) => new Date(value * 1000);
    const intervals = [
      { startedAt: seconds(10), endedAt: seconds(20) },
      { startedAt: seconds(100), endedAt: null },
    ];
    expect(
      elapsedMilliseconds(intervals, seconds(120), deadline(seconds(105), 15)),
    ).toBe(30_000);
    expect(
      elapsedMilliseconds(intervals, seconds(2000), deadline(seconds(105), 15)),
    ).toBe(915_000);
    expect(
      elapsedMilliseconds(
        intervals,
        seconds(2000),
        deadline(seconds(105), null),
      ),
    ).toBe(1_910_000);
  });

  it('exige pelo menos um cenário elegível e todos aprovados por requisito', () => {
    expect(validatedPercentage([], new Map())).toBeNull();
    expect(
      validatedPercentage(
        ['sem-vinculo', 'integral', 'parcial'],
        new Map([
          ['integral', ['APPROVED', 'APPROVED']],
          ['parcial', ['APPROVED', 'FAILED']],
        ]),
      ),
    ).toBeCloseTo(100 / 3);
  });
});

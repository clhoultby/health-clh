import { describe, expect, it } from 'vitest';
import { formatBytes, ownUsage } from './persistence';

describe('formatBytes', () => {
  it('scales through the units', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(3 * 1024 ** 3)).toBe('3.0 GB');
  });

  it('handles the boundaries without rolling over wrongly', () => {
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1024 * 1024 - 1)).toBe('1024 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
  });

  it('copes with zero', () => {
    expect(formatBytes(0)).toBe('0 B');
  });
});

describe('ownUsage', () => {
  it('is zero without storage, rather than throwing', () => {
    // Node has no localStorage, which is also the private-browsing case.
    expect(ownUsage(['anything'])).toBe(0);
  });
});

import { describe, it, expect } from 'vitest';
import { insertAt } from '../useEstimatorState';

describe('useEstimatorState helpers', () => {
  it('insertAt prevents duplicates and clamps out-of-range indices', () => {
    const itemA = { id: 'a', title: 'A' };
    const itemB = { id: 'b', title: 'B' };
    const itemC = { id: 'c', title: 'C' };

    // Out-of-range negative index clamps to 0
    expect(insertAt([itemB], itemA, -5)).toEqual([itemA, itemB]);

    // Out-of-range large index clamps to end
    expect(insertAt([itemA, itemB], itemC, 99)).toEqual([itemA, itemB, itemC]);

    // Duplicate id is ignored
    expect(insertAt([itemA, itemB], { id: 'a', title: 'A-dup' }, 0)).toEqual([itemA, itemB]);
  });
});

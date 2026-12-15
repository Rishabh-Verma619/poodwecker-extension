import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { BOOK, BOOK_SETS } from './book';
import { applyUci } from './puzzle';

describe('book puzzles', () => {
  it('has every puzzle except 11, whose diagram is wrong in the book', () => {
    expect(BOOK_SETS.map(({ name, puzzleIds }) => [name, puzzleIds.length])).toEqual([
      ['Easy', 221],
      ['Medium', 762],
      ['Hard', 144],
      ['Combined', 1127],
    ]);
    expect(BOOK['book-11']).toBeUndefined();
  });

  it('has a legal solution that ends on your own move for every puzzle', () => {
    for (const { id, fen, solution } of Object.values(BOOK)) {
      expect(solution.length % 2, id).toBe(1);
      expect(() => new Chess(solution.reduce(applyUci, fen)), id).not.toThrow();
    }
  });
});

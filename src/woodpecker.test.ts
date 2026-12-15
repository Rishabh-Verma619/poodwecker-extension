import { describe, expect, it } from 'vitest';
import { parsePuzzleId, type Puzzle } from './lichess';
import {
  addPuzzle,
  EMPTY_STATE,
  endSet,
  getActiveSet,
  getSchedule,
  getTargetMs,
  isCycleDone,
  isLastCycle,
  markLastCorrect,
  recordAttempt,
  startBookSet,
  startNextCycle,
  startSet,
  type State,
} from './woodpecker';

function puzzle(id: string): Puzzle {
  return { id, rating: 1500, fen: '', solution: [], lastMove: '' };
}

function stateWithPool(...ids: string[]): State {
  return ids.map(puzzle).reduce(addPuzzle, EMPTY_STATE);
}

describe('parsePuzzleId', () => {
  it.each([
    ['https://lichess.org/training/KzuXs', 'KzuXs'],
    ['https://lichess.org/training/fork/KzuXs', 'KzuXs'],
    ['https://lichess.org/fr/training/KzuXs', 'KzuXs'],
    ['https://lichess.org/training/KzuXs?a=1#2', 'KzuXs'],
    ['https://lichess.org/training/mix', null],
    ['https://lichess.org/KzuXsabc', null],
    ['https://example.com/training/KzuXs', null],
  ])('%s -> %s', (url, id) => {
    expect(parsePuzzleId(url)).toBe(id);
  });
});

describe('getSchedule', () => {
  it('halves the days until the set fits in one day', () => {
    expect(getSchedule(28)).toEqual([28, 14, 7, 4, 2, 1]);
    expect(getSchedule(1)).toEqual([1]);
  });

  it('stops after seven cycles', () => {
    expect(getSchedule(365)).toEqual([365, 183, 92, 46, 23, 12, 6]);
  });
});

describe('training set', () => {
  it('does not save the same puzzle twice, in the pool or in the active set', () => {
    let state = stateWithPool('aaaaa', 'aaaaa');
    expect(state.pool).toEqual(['aaaaa']);

    state = addPuzzle(startSet(state, 28, 1), puzzle('aaaaa'));
    expect(state.pool).toEqual([]);
  });

  it('keeps the running set fixed when new puzzles are saved', () => {
    const state = addPuzzle(startSet(stateWithPool('aaaaa'), 28, 1), puzzle('bbbbb'));
    expect(getActiveSet(state)?.puzzleIds).toEqual(['aaaaa']);
    expect(state.pool).toEqual(['bbbbb']);
  });

  it('halves both the days and the target time in the next cycle', () => {
    let state = startSet(stateWithPool('aaaaa', 'bbbbb'), 28, 1);
    state = recordAttempt(state, { puzzleId: 'aaaaa', correct: true, ms: 4000 });
    expect(isCycleDone(getActiveSet(state)!)).toBe(false);
    state = recordAttempt(state, { puzzleId: 'bbbbb', correct: false, ms: 6000 });
    expect(isCycleDone(getActiveSet(state)!)).toBe(true);

    state = startNextCycle(state, 2);
    const set = getActiveSet(state)!;
    expect(set.cycles[1]).toEqual({ startedAt: 2, days: 14, attempts: [] });
    expect(getTargetMs(set, 0)).toBe(null);
    expect(getTargetMs(set, 1)).toBe(5000);
  });

  it('returns missed and unseen puzzles to the pool when a set ends', () => {
    let state = startSet(stateWithPool('aaaaa', 'bbbbb', 'ccccc'), 28, 1);
    state = recordAttempt(state, { puzzleId: 'aaaaa', correct: true, ms: 1 });
    state = recordAttempt(state, { puzzleId: 'bbbbb', correct: false, ms: 1 });
    state = endSet(state, 2);
    expect(getActiveSet(state)).toBeUndefined();
    expect(state.pool).toEqual(['bbbbb', 'ccccc']);
    // A finished puzzle can be saved again if you fail it later
    expect(addPuzzle(state, puzzle('aaaaa')).pool).toContain('aaaaa');
  });

  it('keeps book puzzles and saved puzzles apart', () => {
    let state = startBookSet(stateWithPool('aaaaa'), 'Easy', ['book-1', 'book-2'], 28, 1);
    expect(getActiveSet(state)).toMatchObject({ book: 'Easy', puzzleIds: ['book-1', 'book-2'] });
    expect(state.pool).toEqual(['aaaaa']);

    state = endSet(state, 2);
    expect(getActiveSet(state)).toBeUndefined();
    expect(state.pool).toEqual(['aaaaa']);
  });

  it('counts a missed puzzle as solved when you overrule the book', () => {
    let state = startBookSet(EMPTY_STATE, 'Easy', ['book-1', 'book-2'], 28, 1);
    state = recordAttempt(state, { puzzleId: 'book-1', correct: false, ms: 1 });
    state = recordAttempt(state, { puzzleId: 'book-2', correct: false, ms: 2 });
    state = markLastCorrect(state);
    expect(getActiveSet(state)!.cycles[0].attempts).toEqual([
      { puzzleId: 'book-1', correct: false, ms: 1 },
      { puzzleId: 'book-2', correct: true, ms: 2 },
    ]);
  });

  it('is on its last cycle when the set fits in a day, or at cycle seven', () => {
    let state = startBookSet(EMPTY_STATE, 'Easy', ['book-1'], 365, 1);
    for (let cycle = 2; cycle <= 7; cycle++) {
      expect(isLastCycle(getActiveSet(state)!)).toBe(false);
      state = startNextCycle(state, cycle);
    }
    expect(isLastCycle(getActiveSet(state)!)).toBe(true);
    expect(isLastCycle(getActiveSet(startBookSet(EMPTY_STATE, 'Easy', ['book-1'], 1, 1))!)).toBe(true);
  });
});

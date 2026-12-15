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
  recordAttempt,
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
});

import type { Puzzle } from './lichess';

export type Attempt = { puzzleId: string; correct: boolean; ms: number };
export type Cycle = { startedAt: number; days: number; attempts: Attempt[] };
// `book` is the name of a book set. Sets made from saved Lichess puzzles don't have one.
export type TrainingSet = { puzzleIds: string[]; cycles: Cycle[]; endedAt?: number; book?: string };

export type State = {
  puzzles: Record<string, Puzzle>;
  // Saved puzzles waiting for the next set. A set never changes once it starts.
  pool: string[];
  sets: TrainingSet[];
};

export const EMPTY_STATE: State = { puzzles: {}, pool: [], sets: [] };

export const DAY_MS = 24 * 60 * 60 * 1000;

// The book says to stop here even if you can't do the set in one day
export const MAX_CYCLES = 7;

export function getActiveSet(state: State): TrainingSet | undefined {
  return state.sets.find(set => !set.endedAt);
}

export function isSaved(state: State, id: string): boolean {
  return state.pool.includes(id) || !!getActiveSet(state)?.puzzleIds.includes(id);
}

export function addPuzzle(state: State, puzzle: Puzzle): State {
  if (isSaved(state, puzzle.id)) {
    return state;
  }
  return {
    ...state,
    puzzles: { ...state.puzzles, [puzzle.id]: puzzle },
    pool: [...state.pool, puzzle.id],
  };
}

export function removeFromPool(state: State, id: string): State {
  return { ...state, pool: state.pool.filter(poolId => poolId !== id) };
}

// Each cycle gets half the days of the one before, until the whole set fits in one day
// or you reach the last cycle
export function getSchedule(firstDays: number): number[] {
  const schedule = [firstDays];
  while (schedule[schedule.length - 1] > 1 && schedule.length < MAX_CYCLES) {
    schedule.push(Math.ceil(schedule[schedule.length - 1] / 2));
  }
  return schedule;
}

export function startSet(state: State, days: number, now: number): State {
  const set: TrainingSet = {
    puzzleIds: state.pool,
    cycles: [{ startedAt: now, days, attempts: [] }],
  };
  return { ...state, pool: [], sets: [...state.sets, set] };
}

export function startBookSet(
  state: State,
  book: string,
  puzzleIds: string[],
  days: number,
  now: number,
): State {
  const set: TrainingSet = { book, puzzleIds, cycles: [{ startedAt: now, days, attempts: [] }] };
  return { ...state, sets: [...state.sets, set] };
}

export function getCurrentCycle(set: TrainingSet): Cycle {
  return set.cycles[set.cycles.length - 1];
}

export function isCycleDone(set: TrainingSet): boolean {
  return getCurrentCycle(set).attempts.length >= set.puzzleIds.length;
}

export function isLastCycle(set: TrainingSet): boolean {
  return getCurrentCycle(set).days === 1 || set.cycles.length >= MAX_CYCLES;
}

function updateActiveSet(state: State, change: (set: TrainingSet) => TrainingSet): State {
  return { ...state, sets: state.sets.map(set => (set.endedAt ? set : change(set))) };
}

export function recordAttempt(state: State, attempt: Attempt): State {
  return updateActiveSet(state, set => {
    const cycle = getCurrentCycle(set);
    return {
      ...set,
      cycles: [...set.cycles.slice(0, -1), { ...cycle, attempts: [...cycle.attempts, attempt] }],
    };
  });
}

// For when your move was as good as the book's
export function markLastCorrect(state: State): State {
  return updateActiveSet(state, set => {
    const cycle = getCurrentCycle(set);
    const last = cycle.attempts[cycle.attempts.length - 1];
    return {
      ...set,
      cycles: [
        ...set.cycles.slice(0, -1),
        { ...cycle, attempts: [...cycle.attempts.slice(0, -1), { ...last, correct: true }] },
      ],
    };
  });
}

export function startNextCycle(state: State, now: number): State {
  return updateActiveSet(state, set => ({
    ...set,
    cycles: [
      ...set.cycles,
      { startedAt: now, days: Math.ceil(getCurrentCycle(set).days / 2), attempts: [] },
    ],
  }));
}

// Saved puzzles not solved in the latest cycle go back to the pool for the next set
export function endSet(state: State, now: number): State {
  const set = getActiveSet(state);
  if (!set) {
    return state;
  }

  const ended = updateActiveSet(state, active => ({ ...active, endedAt: now }));
  if (set.book) {
    return ended;
  }

  const solved = getCurrentCycle(set)
    .attempts.filter(attempt => attempt.correct)
    .map(attempt => attempt.puzzleId);

  return {
    ...ended,
    pool: [...set.puzzleIds.filter(id => !solved.includes(id)), ...state.pool],
  };
}

export function getTotals(cycle: Cycle): { correct: number; ms: number } {
  return {
    correct: cycle.attempts.filter(attempt => attempt.correct).length,
    ms: cycle.attempts.reduce((total, attempt) => total + attempt.ms, 0),
  };
}

// The solving time to beat: half of what the previous cycle took
export function getTargetMs(set: TrainingSet, cycleIndex: number): number | null {
  return cycleIndex === 0 ? null : getTotals(set.cycles[cycleIndex - 1]).ms / 2;
}

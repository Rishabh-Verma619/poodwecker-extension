import { useState } from 'react';
import { BOOK } from './book';
import ChessPuzzle from './ChessPuzzle';
import { formatTime } from './format';
import { updateState } from './storage';
import {
  getCurrentCycle,
  getTargetMs,
  getTotals,
  markLastCorrect,
  recordAttempt,
  type State,
  type TrainingSet,
} from './woodpecker';

type ReviewProps = {
  set: TrainingSet;
  puzzles: State['puzzles'];
  onExit: () => void;
};

export default function Review({ set, puzzles, onExit }: ReviewProps) {
  const cycle = getCurrentCycle(set);
  // Attempts are saved as soon as a puzzle ends, but the puzzle stays up until you press Next
  const [index, setIndex] = useState(cycle.attempts.length);

  const puzzleId = set.puzzleIds[index];
  const { correct, ms } = getTotals(cycle);
  const targetMs = getTargetMs(set, set.cycles.length - 1);

  function handleNext() {
    if (index + 1 >= set.puzzleIds.length) {
      onExit();
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <main className="review">
      <ChessPuzzle
        key={puzzleId}
        puzzle={BOOK[puzzleId] ?? puzzles[puzzleId]}
        onFinish={(isCorrect, puzzleMs) =>
          updateState(state => recordAttempt(state, { puzzleId, correct: isCorrect, ms: puzzleMs }))
        }
        onOverrule={() => updateState(markLastCorrect)}
        onNext={handleNext}
      />
      <div className="cycle-panel">
        <h2>Cycle {set.cycles.length}</h2>
        <p>
          Puzzle {index + 1} of {set.puzzleIds.length}
        </p>
        <p>
          Solved {correct} of {cycle.attempts.length}
        </p>
        <p>
          Cycle time {formatTime(ms)}
          {targetMs !== null && ` (target ${formatTime(targetMs)})`}
        </p>
        <button onClick={onExit}>Exit review</button>
      </div>
    </main>
  );
}

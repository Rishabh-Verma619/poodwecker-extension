import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { formatTime } from './format';
import { analysisUrl, puzzleUrl, type Puzzle } from './lichess';
import { applyUci, checkPuzzleMove } from './puzzle';
import ResizableBoard from './ResizableBoard';
import { useStopwatch } from './useStopwatch';

const REPLY_DELAY_MS = 500;
const LAST_MOVE_STYLE = { backgroundColor: 'rgba(255, 213, 0, 0.45)' };

function getLastMoveStyles(lastMove?: string) {
  return lastMove
    ? { [lastMove.slice(0, 2)]: LAST_MOVE_STYLE, [lastMove.slice(2, 4)]: LAST_MOVE_STYLE }
    : {};
}

type ChessPuzzleProps = {
  puzzle: Puzzle;
  onFinish: (correct: boolean, ms: number) => void;
  onOverrule: () => void;
  onNext: () => void;
};

export default function ChessPuzzle({ puzzle, onFinish, onOverrule, onNext }: ChessPuzzleProps) {
  // Every position so far, from the one the puzzle starts with to the latest
  const [positions, setPositions] = useState([{ fen: puzzle.fen, lastMove: puzzle.lastMove }]);
  // The earlier position being looked at with the arrow keys, or null for the latest
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<'solved' | 'missed' | null>(null);
  // Whether a wrong move ended the puzzle, and whether you then said it was just as good
  const [playedWrong, setPlayedWrong] = useState(false);
  const [isOverruled, setIsOverruled] = useState(false);
  const [color] = useState(new Chess(puzzle.fen).turn() === 'w' ? 'white' : 'black');
  const ms = useStopwatch(!result);

  const latest = positions.length - 1;
  const { fen } = positions[latest];
  const shown = positions[viewIndex ?? latest];

  // The player makes the even moves in the solution, and the opponent replies with the odd ones.
  // After a miss, the rest of the solution plays out by itself.
  const isAutoPlaying = step < puzzle.solution.length && (result === 'missed' || step % 2 === 1);

  useEffect(() => {
    if (!isAutoPlaying) {
      return;
    }

    const timer = setTimeout(() => {
      addPosition(applyUci(fen, puzzle.solution[step]), puzzle.solution[step]);
      setStep(step + 1);
    }, REPLY_DELAY_MS);

    return () => clearTimeout(timer);
  }, [isAutoPlaying, fen, puzzle.solution, step]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      // Alt+Left is the browser's Back shortcut
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.key === 'ArrowLeft' && latest > 0) {
        event.preventDefault();
        setViewIndex(current => Math.max(0, (current ?? latest) - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setViewIndex(current => (current === null || current + 1 >= latest ? null : current + 1));
      } else if (event.key === 'Enter' && result && !(event.target as Element).closest('button, a')) {
        // The Next button handles Enter itself, but loses focus when you click elsewhere
        onNext();
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [latest, onNext, result]);

  function addPosition(newFen: string, lastMove: string) {
    setPositions(current => [...current, { fen: newFen, lastMove }]);
  }

  function finish(outcome: 'solved' | 'missed') {
    setResult(outcome);
    setViewIndex(null);
    onFinish(outcome === 'solved', ms);
  }

  function handleDrop(from: string, to: string | null) {
    if (!to) {
      return false;
    }

    const move = checkPuzzleMove(fen, from, to, puzzle.solution[step]);

    if (move.status === 'illegal') {
      return false;
    }
    if (move.status === 'wrong') {
      setPlayedWrong(true);
      finish('missed');
      return false;
    }

    const nextStep = move.status === 'checkmate' ? puzzle.solution.length : step + 1;
    addPosition(move.fen, from + to);
    setStep(nextStep);
    if (nextStep >= puzzle.solution.length) {
      finish('solved');
    }
    return true;
  }

  let status = `Find the best move for ${color}`;
  if (viewIndex !== null) {
    status = 'Looking at an earlier position. Press → to go forward.';
  } else if (isOverruled) {
    status = 'Counted as solved.';
  } else if (result === 'solved') {
    status = 'Solved!';
  } else if (result === 'missed') {
    status = isAutoPlaying ? 'Missed. Watch the solution...' : 'Missed. That was the solution.';
  }

  return (
    <>
      <ResizableBoard>
        <Chessboard
          options={{
            position: shown.fen,
            boardOrientation: color as 'white' | 'black',
            allowDragging: !result && !isAutoPlaying && viewIndex === null,
            squareStyles: getLastMoveStyles(shown.lastMove),
            onPieceDrop: ({ sourceSquare, targetSquare }) => handleDrop(sourceSquare, targetSquare),
          }}
        />
      </ResizableBoard>
      <div className="puzzle-panel">
        <div className="timer">{formatTime(ms)}</div>
        <p role="status" className={isOverruled ? 'solved' : (result ?? '')}>
          {status}
        </p>
        {result ? (
          <>
            <button className="primary" onClick={onNext} autoFocus>
              Next (Enter)
            </button>
            {/* Book positions can have more than one good move. Lichess puzzles have only one. */}
            {puzzle.explanation && playedWrong && !isOverruled && (
              <button
                onClick={() => {
                  setIsOverruled(true);
                  onOverrule();
                }}
              >
                My move was just as good
              </button>
            )}
            <a href={puzzle.explanation ? analysisUrl(puzzle.fen) : puzzleUrl(puzzle.id)} target="_blank">
              Open on Lichess
            </a>
            {puzzle.explanation && (
              <div className="explanation">
                <p>{puzzle.title}</p>
                <p>
                  {puzzle.explanation
                    .split('**')
                    .map((text, index) => (index % 2 ? <b key={index}>{text}</b> : text))}
                </p>
              </div>
            )}
          </>
        ) : (
          <button onClick={() => finish('missed')}>Show solution</button>
        )}
      </div>
    </>
  );
}

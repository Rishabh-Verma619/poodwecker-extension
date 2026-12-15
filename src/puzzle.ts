import { Chess } from 'chess.js';

export type PuzzleMove =
  | { status: 'correct' | 'checkmate'; fen: string }
  | { status: 'wrong' }
  | { status: 'illegal' };

export function applyUci(fen: string, uci: string): string {
  const game = new Chess(fen);
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return game.fen();
}

export function checkPuzzleMove(fen: string, from: string, to: string, expected: string): PuzzleMove {
  // Uses the solution's promotion piece, because the board can't ask which piece you want
  if (expected.slice(0, 4) === from + to) {
    return { status: 'correct', fen: applyUci(fen, expected) };
  }

  const game = new Chess(fen);
  try {
    game.move({ from, to, promotion: 'q' });
  } catch {
    return { status: 'illegal' };
  }

  // Lichess accepts any checkmate, even one that differs from the listed solution
  return game.isCheckmate() ? { status: 'checkmate', fen: game.fen() } : { status: 'wrong' };
}

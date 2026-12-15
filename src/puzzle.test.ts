import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { applyUci, checkPuzzleMove } from './puzzle';

const FEN = 'rnbqr1k1/ppp2pp1/3b4/3B2P1/3P4/4n3/PPP2PP1/RN1QK2R w KQ - 0 1';

describe('checkPuzzleMove', () => {
  it('accepts the solution move', () => {
    const move = checkPuzzleMove(FEN, 'h1', 'h8', 'h1h8');
    expect(move.status).toBe('correct');
  });

  it('rejects a legal move that is not the solution', () => {
    expect(checkPuzzleMove(FEN, 'a2', 'a3', 'h1h8').status).toBe('wrong');
  });

  it('rejects an illegal move', () => {
    expect(checkPuzzleMove(FEN, 'a2', 'a5', 'h1h8').status).toBe('illegal');
  });

  it('uses the promotion piece from the solution', () => {
    const move = checkPuzzleMove('8/P6k/8/8/8/8/7K/8 w - - 0 1', 'a7', 'a8', 'a7a8n');
    expect(move).toMatchObject({ status: 'correct', fen: expect.stringMatching(/^N7/) });
  });

  it('accepts a different checkmate from the listed solution', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R3R1K1 w - - 0 1';
    expect(checkPuzzleMove(fen, 'e1', 'e8', 'a1a8').status).toBe('checkmate');
  });
});

describe('applyUci', () => {
  it('plays a whole solution in turn', () => {
    const solution = ['h1h8', 'g8h8', 'd1h5', 'h8g8', 'h5f7', 'g8h8', 'f7h5'];
    const fen = solution.reduce(applyUci, FEN);
    expect(new Chess(fen).isCheckmate()).toBe(true);
  });
});

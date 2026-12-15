import bookPuzzles from './book-puzzles.json';
import type { Puzzle } from './lichess';

type BookPuzzle = { number: number; game: string; fen: string; solution: string[]; explanation: string };

function bookId(number: number): string {
  return `book-${number}`;
}

// Puzzles from The Woodpecker Method. They ship with the extension, so only their ids are stored.
export const BOOK: Record<string, Puzzle> = Object.fromEntries(
  (bookPuzzles as BookPuzzle[]).map(({ number, game, ...puzzle }) => [
    bookId(number),
    { ...puzzle, id: bookId(number), title: `#${number} ${game}` },
  ]),
);

function idsBetween(first: number, last: number): string[] {
  return (bookPuzzles as BookPuzzle[])
    .filter(({ number }) => number >= first && number <= last)
    .map(({ number }) => bookId(number));
}

export const BOOK_SETS = [
  { name: 'Easy', puzzleIds: idsBetween(1, 222) },
  { name: 'Medium', puzzleIds: idsBetween(223, 984) },
  { name: 'Hard', puzzleIds: idsBetween(985, 1128) },
  { name: 'Combined', puzzleIds: idsBetween(1, 1128) },
];

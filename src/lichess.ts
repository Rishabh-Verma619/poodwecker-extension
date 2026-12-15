export type Puzzle = {
  id: string;
  rating: number;
  fen: string;
  solution: string[];
  lastMove: string;
};

export function puzzleUrl(id: string): string {
  return `https://lichess.org/training/${id}`;
}

// Matches /training/KzuXs, /training/fork/KzuXs and /fr/training/KzuXs
export function parsePuzzleId(url: string): string | null {
  return url.trim().match(/^https:\/\/lichess\.org\/(?:.+\/)?training\/(?:[^/]+\/)?(\w{5})\/?(?:[?#].*)?$/)?.[1] ?? null;
}

export async function fetchPuzzle(id: string): Promise<Puzzle> {
  const response = await fetch(`https://lichess.org/api/puzzle/${id}`);
  if (!response.ok) {
    throw new Error(`Lichess puzzle request failed: ${response.status}`);
  }

  const { puzzle } = await response.json();
  return {
    id: puzzle.id,
    rating: puzzle.rating,
    fen: puzzle.fen,
    solution: puzzle.solution,
    lastMove: puzzle.lastMove,
  };
}

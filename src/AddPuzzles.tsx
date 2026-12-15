import { useState } from 'react';
import { fetchPuzzle, parsePuzzleId } from './lichess';
import { updateState } from './storage';
import { addPuzzle } from './woodpecker';

export default function AddPuzzles() {
  const [text, setText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState('');

  async function handleAdd() {
    setIsAdding(true);
    setMessage('');
    const failed: string[] = [];

    // One at a time, because Lichess asks clients not to send requests in parallel
    for (const url of text.split(/\s+/).filter(Boolean)) {
      try {
        const id = parsePuzzleId(url);
        if (!id) {
          throw new Error('Not a puzzle URL');
        }
        const puzzle = await fetchPuzzle(id);
        await updateState(state => addPuzzle(state, puzzle));
      } catch {
        failed.push(url);
      }
    }

    setText(failed.join('\n'));
    setMessage(failed.length ? `Could not add ${failed.length}. They are still in the box.` : 'Added.');
    setIsAdding(false);
  }

  return (
    <section>
      <h2>Add by URL</h2>
      <p>For puzzles you are not looking at right now. One URL per line.</p>
      <textarea
        rows={4}
        value={text}
        placeholder="https://lichess.org/training/KzuXs"
        onChange={event => setText(event.target.value)}
      />
      <button onClick={handleAdd} disabled={isAdding || !text.trim()}>
        {isAdding ? 'Adding...' : 'Add'}
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

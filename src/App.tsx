import { useEffect, useState } from 'react';
import AddPuzzles from './AddPuzzles';
import { puzzleUrl } from './lichess';
import Review from './Review';
import SetCard from './SetCard';
import { loadState, updateState } from './storage';
import {
  DAY_MS,
  endSet,
  getActiveSet,
  getCurrentCycle,
  getSchedule,
  isCycleDone,
  removeFromPool,
  startNextCycle,
  startSet,
  type State,
  type TrainingSet,
} from './woodpecker';

const DEFAULT_DAYS = 28;

function getDeadline(set: TrainingSet): string {
  const { startedAt, days } = getCurrentCycle(set);
  const deadline = startedAt + days * DAY_MS;
  const date = new Date(deadline).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  return Date.now() > deadline ? `Overdue since ${date}` : `Finish by ${date}`;
}

export default function App() {
  const [state, setState] = useState<State | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [days, setDays] = useState(DEFAULT_DAYS);

  useEffect(() => {
    const refresh = () => loadState().then(setState);
    refresh();
    chrome.storage.onChanged.addListener(refresh);
    return () => chrome.storage.onChanged.removeListener(refresh);
  }, []);

  if (!state) {
    return null;
  }

  const set = getActiveSet(state);
  const finishedSets = state.sets.filter(({ endedAt }) => endedAt);

  if (set && isReviewing) {
    return <Review set={set} puzzles={state.puzzles} onExit={() => setIsReviewing(false)} />;
  }

  async function handleNextCycle() {
    await updateState(current => startNextCycle(current, Date.now()));
    setIsReviewing(true);
  }

  function handleEndSet() {
    if (confirm('End this set? Puzzles you did not solve in the latest cycle go back to the waiting list.')) {
      updateState(current => endSet(current, Date.now()));
    }
  }

  const isLastCycle = set && getCurrentCycle(set).days === 1;

  return (
    <main className="home">
      <h1>Woodpecker</h1>

      {set && (
        <section>
          <h2>Current set: {set.puzzleIds.length} puzzles</h2>
          <SetCard set={set} />
          {!isCycleDone(set) && (
            <>
              <p>{getDeadline(set)}</p>
              <button className="primary" onClick={() => setIsReviewing(true)}>
                {getCurrentCycle(set).attempts.length ? 'Continue review' : 'Start review'}
              </button>
            </>
          )}
          {isCycleDone(set) && !isLastCycle && (
            <>
              <p>Cycle {set.cycles.length} done. Rest as long as you like: the clock starts with the next cycle.</p>
              <button className="primary" onClick={handleNextCycle}>
                Start cycle {set.cycles.length + 1}
              </button>
            </>
          )}
          {isCycleDone(set) && isLastCycle && <p>You did the whole set in one day. This set is complete.</p>}
          <button onClick={handleEndSet}>End set</button>
        </section>
      )}

      <section>
        <h2>Waiting for the next set: {state.pool.length}</h2>
        <p>To add a puzzle, click the Woodpecker icon while it is open on Lichess.</p>
        {!set && state.pool.length > 0 && (
          <div className="start-set">
            <label>
              Days for the first cycle{' '}
              <input
                type="number"
                min={1}
                value={days}
                onChange={event => setDays(Math.max(1, Math.floor(event.target.valueAsNumber) || 1))}
              />
            </label>
            <p>Schedule: {getSchedule(days).join(' → ')} days</p>
            <button
              className="primary"
              onClick={() => updateState(current => startSet(current, days, Date.now()))}
            >
              Start a set with {state.pool.length} puzzles
            </button>
          </div>
        )}
        <ul>
          {state.pool.map(id => (
            <li key={id}>
              <a href={puzzleUrl(id)} target="_blank">
                {puzzleUrl(id)}
              </a>
              <span>{state.puzzles[id].rating}</span>
              <button onClick={() => updateState(current => removeFromPool(current, id))}>Remove</button>
            </li>
          ))}
        </ul>
      </section>

      <AddPuzzles />

      {finishedSets.length > 0 && (
        <section>
          <h2>Finished sets</h2>
          {finishedSets.map(finished => (
            <SetCard key={finished.endedAt} set={finished} />
          ))}
        </section>
      )}
    </main>
  );
}

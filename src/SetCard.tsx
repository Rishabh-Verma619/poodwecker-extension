import { formatTime } from './format';
import { getTargetMs, getTotals, type TrainingSet } from './woodpecker';

export default function SetCard({ set }: { set: TrainingSet }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Cycle</th>
          <th>Days allowed</th>
          <th>Done</th>
          <th>Solved</th>
          <th>Time</th>
          <th>Target</th>
        </tr>
      </thead>
      <tbody>
        {set.cycles.map((cycle, index) => {
          const { correct, ms } = getTotals(cycle);
          const targetMs = getTargetMs(set, index);
          const done = cycle.attempts.length;
          return (
            <tr key={cycle.startedAt}>
              <td>{index + 1}</td>
              <td>{cycle.days}</td>
              <td>
                {done}/{set.puzzleIds.length}
              </td>
              <td>{done ? `${Math.round((correct / done) * 100)}%` : '-'}</td>
              <td>{formatTime(ms)}</td>
              <td>{targetMs === null ? '-' : formatTime(targetMs)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

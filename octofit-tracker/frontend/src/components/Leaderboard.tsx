import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from './useApiData.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const { data, loading, error } = useApiData<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
  return <CapabilityCard title="Leaderboard" description="Compare team point totals.">
    {loading ? <p role="status">Loading leaderboard...</p> : error ? <p role="alert">Unable to load leaderboard: {error}</p> :
      data?.leaderboard.length ? <ol>{data.leaderboard.map((entry) =>
        <li key={entry.rank}>{entry.teamName}: {entry.totalPoints} points</li>)}</ol> :
        <p role="status">No leaderboard rankings yet.</p>}
  </CapabilityCard>;
}

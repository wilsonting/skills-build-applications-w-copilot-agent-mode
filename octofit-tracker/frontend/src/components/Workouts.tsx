import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from './useApiData.js';

type WorkoutSuggestion = { title: string; focus: string; minutes: number; reason: string };

export default function Workouts() {
  const { data, loading, error } = useApiData<{ suggestions: WorkoutSuggestion[] }>(
    `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
  );
  return <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
    {loading ? <p role="status">Loading workout suggestions...</p> : error ? <p role="alert">Unable to load workout suggestions: {error}</p> :
      data?.suggestions.length ? <ul>{data.suggestions.map((suggestion) =>
        <li key={suggestion.title}>{suggestion.title}: {suggestion.focus}, {suggestion.minutes} minutes. {suggestion.reason}</li>)}</ul> :
        <p role="status">No workout suggestions available.</p>}
  </CapabilityCard>;
}

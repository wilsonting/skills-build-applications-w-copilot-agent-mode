import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from './useApiData.js';

type Team = { name: string; mascot: string; members: string[] };

export default function Teams() {
  const { data, loading, error } = useApiData<{ teams: Team[] }>('/api/teams');
  return <CapabilityCard title="Teams" description="Manage teams and members.">
    {loading ? <p role="status">Loading teams...</p> : error ? <p role="alert">Unable to load teams: {error}</p> :
      data?.teams.length ? <ul>{data.teams.map((team) =>
        <li key={team.name}>{team.name} ({team.mascot}) - {team.members.length} members</li>)}</ul> :
        <p role="status">No teams yet.</p>}
  </CapabilityCard>;
}

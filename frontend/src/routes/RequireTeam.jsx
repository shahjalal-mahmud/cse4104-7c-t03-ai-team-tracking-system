import { Navigate, Outlet } from 'react-router-dom';
import { useMyTeam } from '../context/TeamContext.jsx';

export default function RequireTeam({ leaderOnly = false }) {
  const { hasTeam, isLeader, loading } = useMyTeam();
  if (loading && !hasTeam) return <p className="p-4">Loading…</p>;
  if (!hasTeam) return <Navigate to="/team/create" replace />;
  if (leaderOnly && !isLeader) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

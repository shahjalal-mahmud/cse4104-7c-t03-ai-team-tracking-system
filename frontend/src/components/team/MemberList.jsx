import { useState } from 'react';
import { teamApi } from '../../api/teamApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import DataTable from '../common/DataTable.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import { useToast } from '../common/Toast.jsx';

export default function MemberList({ members, teamId, canManage = false, onChanged }) {
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const columns = [
    { key: 'fullName', header: 'Name' },
    { key: 'studentId', header: 'Student ID' },
    { key: 'githubUsername', header: 'GitHub username' },
    { key: 'projectRole', header: 'Project role' },
    {
      key: 'isLeader',
      header: 'Leader',
      render: (m) => (m.isLeader ? <StatusBadge label="Leader" tone="blue" /> : '—'),
    },
  ];
  if (canManage) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      render: (m) =>
        m.isLeader ? (
          '—'
        ) : (
          <Button
            variant="secondary"
            aria-label={`Remove ${m.fullName}`}
            onClick={() => setTarget(m)}
          >
            Remove
          </Button>
        ),
    });
  }

  const remove = async () => {
    setRemoving(true);
    try {
      await teamApi.removeMember(teamId, target.userId);
      toast.success(`${target.fullName} was removed from the team.`);
      setTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(
        err.code === 'CANNOT_REMOVE_LEADER'
          ? 'The leader cannot be removed. Transfer leadership first.'
          : getErrorMessage(err),
      );
      setTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <DataTable
        caption="Team members"
        columns={columns}
        rows={members ?? []}
        rowKey="userId"
        emptyMessage="This team has no members."
      />
      <ConfirmDialog
        open={Boolean(target)}
        title="Remove member?"
        message={`Remove ${target?.fullName ?? 'this member'} from the team?`}
        confirmText="Remove"
        danger
        loading={removing}
        onConfirm={remove}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}

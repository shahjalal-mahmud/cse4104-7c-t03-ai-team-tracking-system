import { useState } from 'react';
import { teamApi } from '../../api/teamApi.js';
import { useMyTeam } from '../../context/TeamContext.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateProjectTitle } from '../../utils/validators.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import { useToast } from '../common/Toast.jsx';
import AddMemberDialog from './AddMemberDialog.jsx';
import TransferLeaderDialog from './TransferLeaderDialog.jsx';

export default function TeamLeaderActions({ team, onChanged }) {
  const { isLeader } = useMyTeam();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  if (!isLeader) return null;

  const startEdit = () => {
    setTitle(team.projectTitle);
    setError('');
    setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const msg = validateProjectTitle(title);
    setError(msg);
    if (msg) return;
    setSaving(true);
    try {
      await teamApi.update(team.id, { projectTitle: title.trim() });
      toast.success('Project title updated.');
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(getFieldErrors(err).projectTitle ?? getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="leader-actions" className="mb-8 rounded border border-slate-200 p-4">
      <h2 id="leader-actions" className="mb-3 text-xl font-semibold text-slate-900">
        Team Leader actions
      </h2>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={startEdit} disabled={editing}>
          Edit project title
        </Button>
        <Button variant="secondary" onClick={() => setAddOpen(true)}>
          Add member
        </Button>
        <Button
          variant="secondary"
          onClick={() => setTransferOpen(true)}
          disabled={!team.members.some((m) => !m.isLeader)}
        >
          Transfer leadership
        </Button>
      </div>

      {editing && (
        <form onSubmit={save} noValidate className="mt-4 max-w-xl space-y-3">
          <Input
            label="Project title"
            name="projectTitle"
            required
            hint="3–150 characters."
            value={title}
            error={error}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
            onBlur={() => setError(validateProjectTitle(title))}
          />
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {addOpen && (
        <AddMemberDialog teamId={team.id} onClose={() => setAddOpen(false)} onAdded={onChanged} />
      )}
      {transferOpen && (
        <TransferLeaderDialog
          team={team}
          onClose={() => setTransferOpen(false)}
          onTransferred={onChanged}
        />
      )}
    </section>
  );
}

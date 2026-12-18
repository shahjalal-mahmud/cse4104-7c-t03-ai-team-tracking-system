import { useState } from 'react';
import { teamApi } from '../../api/teamApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import Modal from '../common/Modal.jsx';
import Select from '../common/Select.jsx';
import { useToast } from '../common/Toast.jsx';

export default function TransferLeaderDialog({ team, onClose, onTransferred }) {
  const toast = useToast();
  const candidates = team.members.filter((m) => !m.isLeader);
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState('select');
  const [saving, setSaving] = useState(false);
  const chosen = candidates.find((m) => m.userId === userId);

  const next = (e) => {
    e.preventDefault();
    if (!chosen) {
      setError('Select a member.');
      return;
    }
    setError('');
    setStep('confirm');
  };

  const transfer = async () => {
    setSaving(true);
    try {
      await teamApi.transferLeader(team.id, userId);
      toast.success(`${chosen.fullName} is now the Team Leader.`);
      onTransferred();
      onClose();
    } catch (err) {
      setSaving(false);
      setStep('select');
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <Modal open={step === 'select'} title="Transfer leadership" onClose={onClose}>
        <form onSubmit={next} noValidate className="space-y-4">
          <Select
            label="New Team Leader"
            required
            value={userId}
            error={error}
            onChange={(e) => {
              setUserId(e.target.value);
              setError('');
            }}
          >
            <option value="">Select a member</option>
            {candidates.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.fullName} ({m.studentId})
              </option>
            ))}
          </Select>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Continue</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={step === 'confirm'}
        title="Transfer leadership?"
        message={`${chosen?.fullName ?? 'This member'} will become the Team Leader. You will become a regular member.`}
        confirmText="Transfer leadership"
        danger
        loading={saving}
        onConfirm={transfer}
        onCancel={() => setStep('select')}
      />
    </>
  );
}

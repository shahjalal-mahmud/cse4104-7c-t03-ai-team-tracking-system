import { useState } from 'react';
import { teamApi } from '../../api/teamApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { validateProjectRole, validateStudentId } from '../../utils/validators.js';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import Modal from '../common/Modal.jsx';
import { useToast } from '../common/Toast.jsx';

function AddMemberForm({ teamId, onClose, onAdded }) {
  const toast = useToast();
  const [studentId, setStudentId] = useState('');
  const [found, setFound] = useState(null);
  const [role, setRole] = useState('');
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [finding, setFinding] = useState(false);
  const [adding, setAdding] = useState(false);

  const find = async () => {
    const msg = validateStudentId(studentId);
    setErrors((e) => ({ ...e, studentId: msg }));
    if (msg) return;
    setFinding(true);
    setBanner('');
    try {
      const { data } = await teamApi.lookupStudent(teamId, studentId.trim());
      setFound(data);
    } catch (err) {
      setFound(null);
      setErrors((e) => ({ ...e, studentId: getErrorMessage(err) }));
      toast.error(getErrorMessage(err));
    } finally {
      setFinding(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!found || found.hasTeam) return;
    const msg = validateProjectRole(role);
    setErrors((er) => ({ ...er, projectRole: msg }));
    if (msg) return;
    setAdding(true);
    setBanner('');
    try {
      await teamApi.addMember(teamId, { studentId: found.studentId, projectRole: role.trim() });
      toast.success(`${found.fullName} was added to the team.`);
      onAdded();
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setBanner(getErrorMessage(err));
      if (err.code === 'ALREADY_IN_TEAM') setFound((f) => ({ ...f, hasTeam: true }));
      toast.error(getErrorMessage(err));
      setAdding(false);
    }
  };

  return (
    <form onSubmit={add} noValidate className="space-y-4">
      {banner && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          <strong>Error: </strong>
          {banner}
        </div>
      )}
      <div className="flex items-end gap-2">
        <Input
          className="flex-1"
          label="Student ID"
          name="studentId"
          inputMode="numeric"
          required
          hint="Exactly 11 digits."
          value={studentId}
          error={errors.studentId}
          onChange={(e) => {
            setStudentId(e.target.value);
            setFound(null);
            setErrors((er) => ({ ...er, studentId: '' }));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              find();
            }
          }}
        />
        <Button variant="secondary" loading={finding} onClick={find}>
          Find
        </Button>
      </div>

      {found && (
        <p role="status">
          Student found: <strong>{found.fullName}</strong> ({found.studentId})
        </p>
      )}
      {found?.hasTeam && (
        <p role="alert" className="font-medium text-red-700">
          This student is already in a team.
        </p>
      )}
      {found && !found.hasTeam && (
        <Input
          label="Project role"
          name="projectRole"
          required
          hint="2–60 characters, for example Backend developer."
          value={role}
          error={errors.projectRole}
          onChange={(e) => {
            setRole(e.target.value);
            setErrors((er) => ({ ...er, projectRole: '' }));
          }}
        />
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={adding}>
          Cancel
        </Button>
        <Button type="submit" loading={adding} disabled={!found || found.hasTeam}>
          Add member
        </Button>
      </div>
    </form>
  );
}

export default function AddMemberDialog({ teamId, onClose, onAdded }) {
  return (
    <Modal open title="Add member" onClose={onClose}>
      <AddMemberForm teamId={teamId} onClose={onClose} onAdded={onAdded} />
    </Modal>
  );
}

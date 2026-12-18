import { useState } from 'react';
import { submissionApi } from '../../api/submissionApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import Button from '../common/Button.jsx';
import { useToast } from '../common/Toast.jsx';

// eslint-disable-next-line react-refresh/only-export-components
export function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function FileList({ submissionId, files }) {
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);

  const download = async (file) => {
    setBusyId(file.id);
    try {
      const { data } = await submissionApi.getDownloadUrl(submissionId, file.id);
      const win = window.open(data.url, '_blank');
      if (win) win.opener = null;
      else window.location.assign(data.url);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (!files?.length) return <p className="text-slate-600">No files were uploaded.</p>;

  return (
    <ul className="divide-y divide-slate-200 rounded border border-slate-200">
      {files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="min-w-0">
            <p className="break-all font-medium text-slate-900">{f.originalFilename}</p>
            <p className="text-sm text-slate-600">{formatSize(f.sizeBytes)}</p>
          </div>
          <Button
            variant="secondary"
            loading={busyId === f.id}
            disabled={busyId !== null}
            aria-label={`Download ${f.originalFilename}`}
            onClick={() => download(f)}
          >
            Download
          </Button>
        </li>
      ))}
    </ul>
  );
}

import { useId, useState } from 'react';
import Button from '../common/Button.jsx';

const DISCLAIMER =
  'Contribution data is based only on commit metadata (number of commits, active days and lines changed). It is not a definitive measure of individual effort, skill or quality. Teams work in different ways, so this data must be read together with other evidence.';

export default function ChartCard({ title, table, children }) {
  const [showTable, setShowTable] = useState(false);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="rounded border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="text-lg font-semibold text-slate-900">
          {title}
        </h3>
        <Button variant="secondary" onClick={() => setShowTable((s) => !s)}>
          {showTable ? 'Show as chart' : 'Show as table'}
        </Button>
      </div>
      <div className="mt-4">
        {showTable ? (
          table
        ) : (
          <div role="img" aria-label={`${title} chart. Use "Show as table" for the data.`}>
            {children}
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-slate-600">{DISCLAIMER}</p>
    </section>
  );
}

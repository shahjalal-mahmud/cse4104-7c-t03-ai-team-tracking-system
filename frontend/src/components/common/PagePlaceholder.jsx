import { useParams } from 'react-router-dom';
import PageHeader from './PageHeader.jsx';

export default function PagePlaceholder({ name }) {
  const params = useParams();
  return (
    <main className="mx-auto max-w-3xl p-4">
      <PageHeader title={name} subtitle="Placeholder page" />
      <p>
        URL params: <code>{JSON.stringify(params)}</code>
      </p>
    </main>
  );
}

import { useEffect, useState } from 'react';
import { countdownText } from '../../utils/dates.js';

export default function Countdown({ deadline }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  return <span>{countdownText(deadline, now)}</span>;
}

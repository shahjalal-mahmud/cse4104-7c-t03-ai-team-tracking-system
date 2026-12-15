// Runs fn after the current request finishes; errors are logged, never thrown.
export function runInBackground(fn, label = 'job') {
  setImmediate(() => {
    Promise.resolve()
      .then(fn)
      .catch((err) => console.error(`Background job failed (${label}):`, err));
  });
}
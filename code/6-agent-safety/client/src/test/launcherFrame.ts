import { onTestFinished } from 'vitest';

// The frame JupyterLab's launcher opens the lab's page in, for the test that calls this: its
// sandbox gives no leave to submit a form (no allow-forms), so the browser drops a submission
// before its event fires, and a form's Enter or its submit button does nothing at all. Here a
// submit is stopped before the page hears of it, as there.
export function inTheLaunchersFrame(): void {
  const drop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener('submit', drop, true);
  onTestFinished(() => window.removeEventListener('submit', drop, true));
}

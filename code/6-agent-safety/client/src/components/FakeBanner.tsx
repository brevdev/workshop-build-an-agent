import './FakeBanner.css';

// On the fake backend, a band across the top of every screen that cannot be closed: nothing
// simulated passes for real.
export function FakeBanner({ fake }: { fake: boolean }) {
  if (!fake) return null;
  return <div className="fake-banner">FAKE BACKEND · nothing on this screen is real</div>;
}

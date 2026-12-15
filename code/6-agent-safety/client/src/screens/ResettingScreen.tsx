import './ResettingScreen.css';

// While the kiosk tears the last session down, before the next one's builder, with nothing picked.
export function ResettingScreen() {
  return (
    <div className="resetting-screen">
      <p className="resetting-text">Resetting…</p>
    </div>
  );
}

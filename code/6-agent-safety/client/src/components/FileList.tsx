import { useId } from 'react';
import './FileList.css';

// How many entries the list shows before it says how many more there are. A list one entry longer
// shows that entry in the line's place instead, so a real export's top level, 14 entries, shows
// whole, run.sh among them, which the README says to run. With the line that says so, the card's
// column stays shorter than the recap's at 1600 x 900, and than the QR code's at 1366 x 768.
const MAX_ENTRIES = 13;

// The top of a repo from the paths of its files: each folder once, with a slash after it, then the
// files at the top, each group in order.
function topLevel(files: string[]): string[] {
  const folders = new Set<string>();
  const loose = new Set<string>();
  for (const path of files) {
    const slash = path.indexOf('/');
    if (slash === -1) loose.add(path);
    else folders.add(path.slice(0, slash + 1));
  }
  return [...[...folders].sort(), ...[...loose].sort()];
}

// What the take-home repo holds, as its top level: `files` are paths from the root of the repo.
export function FileList({ files }: { files: string[] }) {
  const titleId = useId();
  const entries = topLevel(files);
  const shown = entries.length > MAX_ENTRIES + 1 ? entries.slice(0, MAX_ENTRIES) : entries;
  const more = entries.length - shown.length;

  return (
    <section className="file-list" aria-labelledby={titleId}>
      <h2 id={titleId} className="file-list-title">
        In the repo
      </h2>
      <ul className="file-list-entries">
        {shown.map((entry) => (
          <li
            key={entry}
            className={entry.endsWith('/') ? 'file-list-entry folder' : 'file-list-entry'}
          >
            {entry}
          </li>
        ))}
      </ul>
      {more > 0 && <p className="file-list-more">… and {more} more</p>}
    </section>
  );
}

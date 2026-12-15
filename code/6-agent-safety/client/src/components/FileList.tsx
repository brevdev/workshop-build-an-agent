import { useId } from 'react';
import './FileList.css';

// How many entries the list shows before it says how many more there are. A list one entry longer
// shows that entry in the line's place instead. The lab's room/ holds five files, a YAML file for
// each piece that writes one and the log of the commands. With the line that says so, the card's
// column stays shorter than the recap's at 1600 x 900.
const MAX_ENTRIES = 13;

// The files to keep, each by its path, in order: `files` are paths from the module's folder, as
// the lab lists them (lab/server/takehome.py, files), all in room/. Each is named whole, so that
// it can be found: the demo listed a repo's top level, which here would be room/ alone.
export function FileList({ files }: { files: string[] }) {
  const titleId = useId();
  const entries = [...new Set(files)].sort();
  const shown = entries.length > MAX_ENTRIES + 1 ? entries.slice(0, MAX_ENTRIES) : entries;
  const more = entries.length - shown.length;

  return (
    <section className="file-list" aria-labelledby={titleId}>
      <h2 id={titleId} className="file-list-title">
        Files to keep
      </h2>
      <ul className="file-list-entries">
        {shown.map((entry) => (
          <li key={entry} className="file-list-entry">
            {entry}
          </li>
        ))}
      </ul>
      {more > 0 && <p className="file-list-more">… and {more} more</p>}
    </section>
  );
}

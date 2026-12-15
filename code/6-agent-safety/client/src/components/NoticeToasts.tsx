import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Notice } from '../api/stream';
import { plainNotice } from '../content/notices';
import { toldVisitors } from '../hooks/useApiAction';
import { useCalmMotion } from '../hooks/useCalmMotion';
import './NoticeToasts.css';

// A toast: what it says, in the tone of its level, and the notices it stands for.
type Toast = { key: string; text: string; level: Notice['level']; ids: number[] };

// What a notice says to the learner: the line the page noted for it as it pushed it, a refusal's
// by its kind and by what was asked (useApiAction), or else the lab's own notice, which is
// written for the learner and is shown as it is (content/notices.ts).
function plainly({ text, ts }: Notice): string {
  return toldVisitors(text, ts) ?? plainNotice(text);
}

// The key each notice's toast has, by the notice's id, for as long as the notice lives: the
// page's own memory, as a notice's plain line is (useApiAction). What a toast is keyed by is
// what makes it the same toast from one drawing to the next, and a toast whose key changes
// leaves and comes in again with the same words.
const given = new Map<number, string>();

// The toasts for the notices, oldest first. Two notices that say the same to a visitor at the
// same level are one toast, where the first of them stands: a refusal repeated in other words,
// as with another id, reads the same, and is not said twice. In technical mode each notice is a
// toast of its own, in the words it came in.
//
// A toast is keyed by what it says to a visitor and how, and keeps its key for as long as any
// notice behind it lives, in either mode: so nothing leaves and comes again as the first of two
// notices that share a line goes, whether they were one toast or, in technical mode, two; and
// it is the same toast as technical mode goes on and off, its words alone changing. Where one
// toast becomes two, as technical mode goes on, the first keeps the key and the other is keyed
// by itself as well; where two become one, the one is the first's.
function toastsFor(notices: Notice[], technical: boolean): Toast[] {
  const toasts: Toast[] = [];
  const lines = new Map<string, Toast>();
  const taken = new Set<string>();
  for (const notice of notices) {
    const line = `${notice.level}\n${plainly(notice)}`;
    const first = lines.get(line);
    if (first !== undefined && !technical) {
      first.ids.push(notice.id);
      given.set(notice.id, first.key);
      continue;
    }
    // The key it had, unless a toast before it has that one now; else its line, or, with a
    // toast of that line there already, its line and itself.
    const had = given.get(notice.id);
    const key =
      had !== undefined && !taken.has(had)
        ? had
        : taken.has(line)
          ? `${line}\n${notice.id}`
          : line;
    taken.add(key);
    given.set(notice.id, key);
    const toast = {
      key,
      text: technical ? notice.text : plainly(notice),
      level: notice.level,
      ids: [notice.id],
    };
    if (first === undefined) lines.set(line, toast);
    toasts.push(toast);
  }
  // A notice that is gone has no toast to key.
  const live = new Set(notices.map((notice) => notice.id));
  for (const id of given.keys()) if (!live.has(id)) given.delete(id);
  return toasts;
}

// The notices, stacked at the bottom right, newest last, each in the tone of its level. A click
// dismisses one.
//
// A notice is kept in the words of whoever spoke: the web app's for a refusal, the backend's
// for its own. Those name ids, phases and commands, and are for technical mode (`technical`),
// which shows them as they are, as its strip does. Everywhere else a visitor reads plain words
// in their place, and nothing of the notice's own, in a tooltip either.
//
// A notice springs up into its place, and the others make room for it. With calm motion, the
// presenter's switch or the reader's own setting, it is simply there, and simply gone.
export function NoticeToasts({
  notices,
  onDismiss,
  technical = false,
}: {
  notices: Notice[];
  onDismiss: (id: number) => void;
  technical?: boolean;
}) {
  const calm = useCalmMotion();
  const still = Boolean(useReducedMotion()) || calm;
  const moves = still
    ? { initial: false as const, exit: { opacity: 0 }, transition: { duration: 0 } }
    : {
        initial: { opacity: 0, y: 16 },
        exit: { opacity: 0, y: 16 },
        transition: { type: 'spring' as const, stiffness: 400, damping: 30 },
      };
  return (
    <div className="notice-toasts" aria-live="polite">
      <AnimatePresence initial={false}>
        {toastsFor(notices, technical).map((toast) => (
          <motion.button
            key={toast.key}
            type="button"
            layout={!still}
            className="notice-toast"
            data-level={toast.level}
            animate={{ opacity: 1, y: 0 }}
            {...moves}
            onClick={() => toast.ids.forEach((id) => onDismiss(id))}
          >
            {toast.text}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

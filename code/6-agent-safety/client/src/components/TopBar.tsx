import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { SessionView } from '../api/types';
import { StatusPill } from './StatusPill';
import './TopBar.css';

// blocky-bits' header: the NVIDIA mark and the title, with the shell's status on the right, and
// at the right end what App puts there: the reset on every screen. Nothing else navigates.
export function TopBar({ view, children }: { view: SessionView; children?: ReactNode }) {
  return (
    <motion.header
      className="top-bar"
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="top-bar-brand">
        <svg
          className="top-bar-logo"
          viewBox="0 0 100 20"
          fill="currentColor"
          role="img"
          aria-label="NVIDIA"
        >
          <text x="0" y="16" fontSize="16" fontWeight="bold" fontFamily="system-ui">
            NVIDIA
          </text>
        </svg>
        <span className="top-bar-divider" aria-hidden="true">
          |
        </span>
        <span className="top-bar-title">OpenShell Building Blocks</span>
      </div>
      <div className="top-bar-right">
        <StatusPill view={view} />
        {children}
      </div>
    </motion.header>
  );
}

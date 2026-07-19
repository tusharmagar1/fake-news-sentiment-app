/**
 * TubelightNavbar.jsx
 *
 * Adapted from the original Next.js / shadcn component to plain React.
 *
 * Changes from the original source:
 *   • next/link  → plain <button> (SPA, no routing yet — Phase 3 adds it)
 *   • cn()       → clsx (already in package.json)
 *   • All Tailwind utility classes → app's CSS-variable stylesheet
 *   • bg-background/5, border-border, text-primary, bg-muted, etc.
 *     → mapped to --ink-900, --rule, --developing, --ink-800 tokens
 *   • Added LayoutGroup so framer-motion's shared-layout lamp animation
 *     correctly spans sibling buttons
 *   • Accepts activeSection + onSectionChange from App.jsx so clicking
 *     a nav item drives the page's visible content
 */
import React from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import clsx from 'clsx';
import {
  Home,
  ScanSearch,
  Clock,
  FileSpreadsheet,
  Info,
} from 'lucide-react';
import './TubelightNavbar.css';

/* ─── Nav item definitions ─────────────────────────────────────────────── */

const NAV_ITEMS = [
  { id: 'home',    label: 'Home',         Icon: Home            },
  { id: 'analyze', label: 'Analyze',      Icon: ScanSearch      },
  { id: 'history', label: 'History',      Icon: Clock           },
  { id: 'batch',   label: 'Batch Report', Icon: FileSpreadsheet },
  { id: 'about',   label: 'About',        Icon: Info            },
];

/* ─── Component ─────────────────────────────────────────────────────────── */

/**
 * Props
 *   activeSection   string   ID of the currently active nav item
 *   onSectionChange fn       Called with the new section ID when user clicks
 *   className       string   Extra class on the outer wrapper
 */
export default function TubelightNavbar({
  activeSection = 'analyze',
  onSectionChange,
  className,
}) {
  return (
    <nav
      className={clsx('tubelight-nav', className)}
      aria-label="Main navigation"
    >
      <LayoutGroup>
        <div className="tubelight-nav__inner">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                className={clsx(
                  'tubelight-nav__item',
                  isActive && 'tubelight-nav__item--active'
                )}
                onClick={() => onSectionChange?.(id)}
                aria-current={isActive ? 'page' : undefined}
              >
                {/* Framer-motion shared-layout lamp — slides between buttons */}
                {isActive && (
                  <motion.div
                    layoutId="tubelight-lamp"
                    className="tubelight-lamp"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  >
                    <div className="tubelight-lamp__tube">
                      <div className="tubelight-lamp__glow--outer" />
                      <div className="tubelight-lamp__glow--inner" />
                      <div className="tubelight-lamp__glow--core" />
                    </div>
                  </motion.div>
                )}

                {/* Mobile: icon only */}
                <span className="tubelight-nav__icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={2.5} />
                </span>

                {/* Desktop: text label */}
                <span className="tubelight-nav__label">{label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </nav>
  );
}

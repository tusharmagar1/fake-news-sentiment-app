/**
 * HistoryPanel.jsx
 * Reverse-chronological list of completed analyses persisted in localStorage.
 *
 * Props
 *   history       HistoryEntry[]   From useHistory hook
 *   onReopen      fn(result)       Called when user clicks "Reopen" — sets result in App
 *   onRemove      fn(id)           Remove one entry
 *   onClear       fn()             Wipe all entries
 */
import React from 'react';
import './HistoryPanel.css';

/* ─── Helpers ────────────────────────────────────────────────────────────── */

function relativeTime(isoString) {
  const diff = (Date.now() - new Date(isoString).getTime()) / 1000; // seconds
  if (diff < 60)       return 'just now';
  if (diff < 3600)     return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)    return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800)   return `${Math.floor(diff / 86400)}d ago`;
  return new Date(isoString).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function VerdictDot({ verdict }) {
  const isReal = verdict === 'Real';
  return (
    <span
      className={`history-verdict-dot ${isReal ? 'history-verdict-dot--real' : 'history-verdict-dot--fake'}`}
      title={verdict}
    />
  );
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export default function HistoryPanel({ history, onReopen, onRemove, onClear }) {
  if (!history) return null;

  return (
    <section className="history-panel" aria-label="Analysis history">
      <div className="history-panel__header">
        <div>
          <span className="history-panel__title">Analysis History</span>
          <span className="history-panel__count">{history.length} entries</span>
        </div>
        {history.length > 0 && (
          <button
            className="history-panel__clear-btn"
            onClick={onClear}
            title="Clear all history"
          >
            Clear all
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="history-panel__empty">
          <span className="history-panel__empty-icon">🗞</span>
          <p>No analyses yet. Paste text or a URL and run an analysis to start building history.</p>
        </div>
      ) : (
        <ul className="history-panel__list" role="list">
          {history.map((entry) => (
            <li key={entry.id} className="history-entry">
              <div className="history-entry__header">
                <div className="history-entry__indicators">
                  <VerdictDot verdict={entry.verdict} />
                  <span
                    className={`history-entry__verdict ${
                      entry.verdict === 'Real'
                        ? 'history-entry__verdict--real'
                        : 'history-entry__verdict--fake'
                    }`}
                  >
                    {entry.verdict}
                  </span>
                  <span className="history-entry__sep">·</span>
                  <span
                    className={`history-entry__sentiment ${
                      entry.sentiment === 'POSITIVE'
                        ? 'history-entry__sentiment--pos'
                        : 'history-entry__sentiment--neg'
                    }`}
                  >
                    {entry.sentiment === 'POSITIVE' ? '▲ Positive' : '▼ Negative'}
                  </span>
                  <span className="history-entry__sep">·</span>
                  <span className="history-entry__score">
                    {(entry.verdict_score * 100).toFixed(0)}% confident
                  </span>
                </div>
                <span className="history-entry__time">{relativeTime(entry.timestamp)}</span>
              </div>

              <p className="history-entry__title">
                {entry.title !== '(Untitled)'
                  ? entry.title
                  : <em className="history-entry__untitled">Untitled article</em>}
              </p>

              {entry.source_url && (
                <a
                  className="history-entry__url"
                  href={entry.source_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {new URL(entry.source_url).hostname.replace('www.', '')}
                </a>
              )}

              <div className="history-entry__actions">
                <button
                  className="history-entry__reopen-btn"
                  onClick={() => onReopen(entry.result)}
                >
                  Reopen result
                </button>
                <button
                  className="history-entry__delete-btn"
                  onClick={() => onRemove(entry.id)}
                  title="Remove from history"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

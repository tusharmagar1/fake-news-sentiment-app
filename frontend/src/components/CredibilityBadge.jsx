/**
 * CredibilityBadge.jsx
 * Lightweight heuristic source-credibility indicator for URL analyses.
 *
 * IMPORTANT: This badge is purely additive and clearly labeled as a heuristic.
 * It does NOT override or modify the model's fake-news verdict in any way.
 * The classification is based on a static allow/caution list of well-known
 * domains — it says nothing about whether a specific article is true or false.
 *
 * Props
 *   sourceUrl  string  The URL that was scraped (from AnalyzeResponse.source_url)
 */
import React, { useMemo } from 'react';
import './CredibilityBadge.css';

/* ─── Static domain lists ──────────────────────────────────────────────────
   "reliable"  = established news organisations with documented editorial standards
   "caution"   = sources repeatedly flagged by independent fact-checkers or known
                 primarily for partisan/unreliable content
   Neither list is exhaustive — "unknown" is always a valid result.
──────────────────────────────────────────────────────────────────────────── */
const RELIABLE = new Set([
  'bbc.com', 'bbc.co.uk', 'bbc.in',
  'reuters.com', 'apnews.com',
  'nytimes.com', 'theguardian.com', 'washingtonpost.com',
  'npr.org', 'pbs.org', 'economist.com',
  'ft.com', 'wsj.com', 'bloomberg.com',
  'time.com', 'politico.com',
  'abcnews.go.com', 'cbsnews.com', 'nbcnews.com',
  'usatoday.com', 'theatlantic.com', 'newyorker.com',
  'vox.com', 'axios.com', 'thehill.com',
  'latimes.com', 'chicagotribune.com', 'sfchronicle.com',
  'bostonglobe.com', 'scientificamerican.com', 'nature.com',
]);

const CAUTION = new Set([
  'infowars.com', 'naturalnews.com',
  'breitbart.com', 'dailywire.com',
  'thegatewaypundit.com', 'zerohedge.com',
  'rt.com', 'sputniknews.com', 'sputnik.news',
  'oann.com', 'wnd.com',
  'beforeitsnews.com', 'yournewswire.com',
  'dcclothesline.com', 'bigleaguepolitics.com',
  'activistpost.com', '100percentfedup.com',
]);

function extractDomain(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

function classify(url) {
  const domain = extractDomain(url);
  if (!domain) return { status: 'unknown', domain: '?' };

  // Exact match
  if (RELIABLE.has(domain)) return { status: 'reliable', domain };
  if (CAUTION.has(domain)) return { status: 'caution', domain };

  // Sub-domain match (e.g. news.bbc.co.uk → bbc.co.uk)
  const parts = domain.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    if (RELIABLE.has(parent)) return { status: 'reliable', domain };
    if (CAUTION.has(parent)) return { status: 'caution', domain };
  }

  return { status: 'unknown', domain };
}

const CONFIG = {
  reliable: {
    icon: '✓',
    label: 'Established source',
    className: 'credibility-badge credibility-badge--reliable',
  },
  caution: {
    icon: '⚠',
    label: 'Flagged source',
    className: 'credibility-badge credibility-badge--caution',
  },
  unknown: {
    icon: '?',
    label: 'Unknown source',
    className: 'credibility-badge credibility-badge--unknown',
  },
};

export default function CredibilityBadge({ sourceUrl }) {
  const { status, domain } = useMemo(
    () => classify(sourceUrl || ''),
    [sourceUrl]
  );
  const cfg = CONFIG[status];

  return (
    <span className={cfg.className} title={`Domain: ${domain} — heuristic classification`}>
      <span className="credibility-badge__icon">{cfg.icon}</span>
      <span className="credibility-badge__label">{cfg.label}</span>
      <span
        className="credibility-badge__disclaimer"
        title="This is a static heuristic list, not a per-article verdict"
      >
        heuristic
      </span>
    </span>
  );
}

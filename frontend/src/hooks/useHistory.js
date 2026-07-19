/**
 * useHistory.js
 * Custom hook for persisting completed analyses to localStorage.
 *
 * Each entry stores the full AnalyzeResponse so past results can be
 * reopened in ResultClipping without re-hitting the backend.
 *
 * Storage key  : 'verascope-history'
 * Max entries  : 50 (oldest trimmed automatically)
 * Storage limit: ~50 × avg 6 KB ≈ 300 KB — well within the 5 MB quota
 */
import { useState, useCallback } from 'react';

const STORAGE_KEY = 'verascope-history';
const MAX_ENTRIES = 50;

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeStorage(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch (e) {
    console.warn('verascope: could not persist history', e);
  }
}

export function useHistory() {
  const [history, setHistory] = useState(readStorage);

  /**
   * addEntry(result)
   * Call this after every successful single-article analysis.
   */
  const addEntry = useCallback((result) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      title: result.title || '(Untitled)',
      source_url: result.source_url || null,
      verdict: result.fake_news?.label ?? '?',
      verdict_score: result.fake_news?.score ?? 0,
      sentiment: result.sentiment?.label ?? '?',
      sentiment_score: result.sentiment?.score ?? 0,
      result, // full AnalyzeResponse — enables lossless reopen
    };

    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, MAX_ENTRIES);
      writeStorage(next);
      return next;
    });
  }, []);

  /** Remove one entry by id */
  const removeEntry = useCallback((id) => {
    setHistory((prev) => {
      const next = prev.filter((e) => e.id !== id);
      writeStorage(next);
      return next;
    });
  }, []);

  /** Wipe everything */
  const clearHistory = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory([]);
  }, []);

  return { history, addEntry, removeEntry, clearHistory };
}

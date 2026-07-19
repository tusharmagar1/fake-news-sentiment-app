/**
 * App.jsx — page shell, state, API calls, and section routing
 *
 * Section model (controlled by TubelightNavbar):
 *   home     — LandingPage rendering Hero → How it works → Why these models → About → Footer
 *   analyze  — InputDock showing text / URL tabs
 *   history  — Persisted localStorage analysis history list
 *   batch    — InputDock forced to CSV tab + batch results table + analytics dashboard
 *
 * Result visibility:
 *   Single-article result (ResultClipping) is tied to the "analyze" section.
 *   Batch result (BatchTable) is tied to the "batch" section.
 */
import React, { useEffect, useState, useRef } from "react";
import { analyzeCsv, analyzeText, analyzeUrl, checkHealth } from "./api";
import InputDock from "./components/InputDock";
import ResultClipping from "./components/ResultClipping";
import BatchTable from "./components/BatchTable";
import BatchDashboard from "./components/BatchDashboard";
import Background from "./components/Background";
import SplitText from "./components/SplitText";
import TubelightNavbar from "./components/TubelightNavbar";
import HistoryPanel from "./components/HistoryPanel";
import LandingPage from "./components/LandingPage";
import { useHistory } from "./hooks/useHistory";
import "./App.styles.css";

/* ─── Map navbar section IDs to InputDock tab overrides ─────────────────── */
const SECTION_TO_TAB = {
  analyze: "text",
  batch:   "csv",
};

/* ─── Main App ───────────────────────────────────────────────────────────── */

export default function App() {
  const [result, setResult] = useState(null);
  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiUp, setApiUp] = useState(null);
  const [section, setSection] = useState("home"); // default to LandingPage

  // Reference for scrolling to the About section in LandingPage
  const aboutRef = useRef(null);

  // History hook
  const { history, addEntry, removeEntry, clearHistory } = useHistory();

  // Theme support: dark or light
  const [theme, setTheme] = useState(() => localStorage.getItem("verascope-theme") || "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("verascope-theme", theme);
  }, [theme]);

  /* ── API health polling ── */
  useEffect(() => {
    let cancelled = false;
    let delay = 2000;

    async function poll() {
      const up = await checkHealth();
      if (cancelled) return;
      setApiUp(up);
      if (!up) {
        setTimeout(poll, delay);
        delay = Math.min(delay * 1.3, 10_000);
      }
    }
    poll();
    return () => { cancelled = true; };
  }, []);

  /* ── Section change handler ── */
  function handleSectionChange(id) {
    if (id === "home") {
      setSection("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "about") {
      setSection("home");
      setTimeout(() => {
        const el = document.getElementById("about");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 60);
    } else {
      setSection(id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  /* ── History reopen handler ── */
  function handleReopenHistory(pastResult) {
    setResult(pastResult);
    setBatch(null);
    setError("");
    setSection("analyze");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── API handlers ── */
  async function runText({ title, content, explain = true }) {
    setLoading(true);
    setError("");
    setBatch(null);
    try {
      const res = await analyzeText({ title, content, explain });
      setResult(res);
      addEntry(res);
    } catch (e) {
      setError(e.message || "Something went wrong.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function runUrl(url, explain = true) {
    setLoading(true);
    setError("");
    setBatch(null);
    try {
      const res = await analyzeUrl({ url, explain });
      setResult(res);
      addEntry(res);
    } catch (e) {
      setError(e.message || "Could not analyze that URL.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function runCsv(file) {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setBatch(await analyzeCsv(file));
    } catch (e) {
      setError(e.message || "Could not analyze that CSV.");
      setBatch(null);
    } finally {
      setLoading(false);
    }
  }

  /* ── Determine which InputDock tab to force open ── */
  const forcedTab = SECTION_TO_TAB[section] || undefined;

  /* ── Should the input dock be visible? ── */
  const showInput = section === "analyze" || section === "batch";

  return (
    <div className="page-shell">
      <Background theme={theme} />

      {/* Fixed tubelight navbar */}
      <TubelightNavbar
        activeSection={section}
        onSectionChange={handleSectionChange}
      />

      <div className="page">
        <header className="masthead">
          <div className="masthead__top">
            <span className="masthead__eyebrow">AI-ASSISTED VERIFICATION DESK</span>
            <div className="masthead__actions">
              <span
                className={`masthead__status ${
                  apiUp ? "is-up" : apiUp === false ? "is-down" : ""
                }`}
              >
                {apiUp === null
                  ? "checking API…"
                  : apiUp
                  ? "API online"
                  : "API offline — waiting…"}
              </span>

              {/* Theme Toggle Button */}
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                )}
              </button>
            </div>
          </div>
          {section !== "home" && (
            <>
              <SplitText
                text="The Verascope"
                tag="h1"
                className="masthead__title"
                splitType="chars"
                delay={30}
                duration={0.7}
                ease="power3.out"
                from={{ opacity: 0, y: 24 }}
                to={{ opacity: 1, y: 0 }}
                threshold={0.1}
                textAlign="left"
              />
              <div className="masthead__rule" />
              <p className="masthead__tagline">
                Paste an article, drop a URL, or upload a CSV — get a fake-news
                verdict, a sentiment read, and the exact words the models weighed
                to get there.
              </p>
            </>
          )}
        </header>

        <main className="layout">
          {/* ── Landing Page (Hero, How It Works, Why models, About, Footer) ── */}
          {section === "home" && (
            <LandingPage
              onAnalyzeClick={() => handleSectionChange("analyze")}
              onAboutRef={aboutRef}
              history={history}
            />
          )}

          {/* ── Analyze / Batch input ── */}
          {showInput && (
            <InputDock
              onSubmitText={runText}
              onSubmitUrl={runUrl}
              onSubmitCsv={runCsv}
              loading={loading}
              forcedTab={forcedTab}
            />
          )}

          {/* ── History ── */}
          {section === "history" && (
            <HistoryPanel
              history={history}
              onReopen={handleReopenHistory}
              onRemove={removeEntry}
              onClear={clearHistory}
            />
          )}

          {/* ── Shared status / results area ── */}
          {error && <div className="alert">{error}</div>}

          {loading && (
            <div className="loading-strip">
              <span className="loading-strip__dot" />
              <span className="loading-strip__dot" />
              <span className="loading-strip__dot" />
              running models…
            </div>
          )}

          {/* Results are rendered directly below the input card */}
          {!loading && result && section === "analyze" && (
            <ResultClipping result={result} />
          )}

          {!loading && batch && section === "batch" && (
            <>
              <BatchDashboard batch={batch} />
              <BatchTable batch={batch} />
            </>
          )}
        </main>

        {section !== "home" && (
          <footer className="footer">
            <span>
              Sentiment: distilbert-base-uncased-finetuned-sst-2-english
              &nbsp;·&nbsp; Fake News: hamzab/roberta-fake-news-classification
              &nbsp;·&nbsp; Explainability: LIME
            </span>
          </footer>
        )}
      </div>
    </div>
  );
}

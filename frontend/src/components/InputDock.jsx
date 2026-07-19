import React, { useState, useEffect } from "react";
import { sampleCsvUrl } from "../api";

/**
 * Tabbed input panel for the three analysis modes:
 *   text  — paste a headline + article body
 *   url   — provide a link to scrape
 *   csv   — upload a CSV of many articles
 *
 * Props
 *   onSubmitText({ title, content, explain })
 *   onSubmitUrl(url, explain)
 *   onSubmitCsv(file)
 *   loading — bool, disables submit while a request is in flight
 */
export default function InputDock({ onSubmitText, onSubmitUrl, onSubmitCsv, loading, forcedTab }) {
  const [activeTab, setActiveTab] = useState(forcedTab || "text"); // "text" | "url" | "csv"

  // Sync to external tab selection (e.g. navbar "Batch" → "csv")
  useEffect(() => {
    if (forcedTab) setActiveTab(forcedTab);
  }, [forcedTab]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [explain, setExplain] = useState(true);

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (content.trim()) {
      onSubmitText({ title, content, explain });
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmitUrl(url, explain);
    }
  };

  const handleCsvSubmit = (e) => {
    e.preventDefault();
    if (file) {
      onSubmitCsv(file);
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    setFile(f || null);
    setFileName(f ? f.name : "");
  };

  return (
    <div className="dock">
      {/* Tab bar */}
      <div className="dock__tabs">
        {[
          { id: "text", label: "Paste Text" },
          { id: "url",  label: "From URL"  },
          { id: "csv",  label: "Upload CSV" },
        ].map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`dock__tab${activeTab === id ? " dock__tab--active" : ""}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Paste-text panel */}
      {activeTab === "text" && (
        <form onSubmit={handleTextSubmit}>
          <div className="dock__panel">
            <input
              type="text"
              placeholder="Headline (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="dock__input"
            />
            <textarea
              placeholder="Article body (required)"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="dock__textarea"
              rows={6}
            />
          </div>
          <div className="dock__footer">
            <label className="dock__explain-toggle">
              <input
                type="checkbox"
                checked={explain}
                onChange={(e) => setExplain(e.target.checked)}
              />
              Show word-level explanation (LIME)
            </label>
            <button
              type="submit"
              disabled={loading || !content.trim()}
              className="dock__submit"
            >
              {loading ? "Analyzing…" : "Analyze Text"}
            </button>
          </div>
        </form>
      )}

      {/* URL panel */}
      {activeTab === "url" && (
        <form onSubmit={handleUrlSubmit}>
          <div className="dock__panel">
            <input
              type="url"
              placeholder="https://example.com/article"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="dock__input"
            />
          </div>
          <div className="dock__footer">
            <label className="dock__explain-toggle">
              <input
                type="checkbox"
                checked={explain}
                onChange={(e) => setExplain(e.target.checked)}
              />
              Show word-level explanation (LIME)
            </label>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="dock__submit"
            >
              {loading ? "Scraping…" : "Scrape & Analyze"}
            </button>
          </div>
        </form>
      )}

      {/* CSV panel */}
      {activeTab === "csv" && (
        <form onSubmit={handleCsvSubmit}>
          <div className="dock__panel">
            <div className="dock__csv">
              <label className="dock__file-label" htmlFor="csv-upload">
                {fileName ? `📄 ${fileName}` : "Click to choose a CSV file"}
                <input
                  id="csv-upload"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="dock__file-input"
                />
              </label>
              <p className="dock__hint">
                Needs a <code>content</code> (or <code>text</code>) column;{" "}
                <code>title</code> is optional.{" "}
                <a
                  className="dock__sample-link"
                  href={sampleCsvUrl()}
                  download="sample.csv"
                >
                  Download sample CSV
                </a>
              </p>
            </div>
          </div>
          <div className="dock__footer">
            <span />
            <button
              type="submit"
              disabled={loading || !file}
              className="dock__submit"
            >
              {loading ? "Analyzing…" : "Analyze Batch"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

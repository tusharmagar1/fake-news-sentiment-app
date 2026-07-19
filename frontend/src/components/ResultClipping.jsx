import React, { useState, useRef } from "react";
import ConfidenceBar from "./ConfidenceBar";
import HighlightedText from "./HighlightedText";
import VerdictStamp from "./VerdictStamp";
import BorderGlow from "./BorderGlow";
import SignalChips from "./SignalChips";
import CredibilityBadge from "./CredibilityBadge";
import html2canvas from "html2canvas";

const SENTIMENT_EMOJI = { POSITIVE: "▲", NEGATIVE: "▼" };

export default function ResultClipping({ result }) {
  const [view, setView] = useState("fake_news"); // "fake_news" | "sentiment"
  const clippingRef = useRef(null);

  if (!result) return null;

  const { title, content, source_url, sentiment, fake_news, sentiment_explanation, fake_news_explanation } = result;

  const wordCount = (content || "").trim().split(/\s+/).filter(Boolean).length;
  const activeExplanation = view === "fake_news" ? fake_news_explanation : sentiment_explanation;

  const exportPng = async () => {
    if (!clippingRef.current) return;
    try {
      // Calculate a slight rotation adjustment or remove temporary transform styles so html2canvas snaps cleanly
      const originalTransform = clippingRef.current.style.transform;
      clippingRef.current.style.transform = "none";

      const canvas = await html2canvas(clippingRef.current, {
        scale: 2, // high quality
        useCORS: true,
        backgroundColor: null, // respect CSS background (var(--paper))
        logging: false,
      });

      clippingRef.current.style.transform = originalTransform;

      const link = document.createElement("a");
      link.download = `verascope-clipping-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Exporting clipping PNG failed:", err);
    }
  };

  return (
    <BorderGlow
      backgroundColor="transparent"
      borderRadius={6}
      glowRadius={28}
      glowIntensity={0.7}
      edgeSensitivity={35}
      coneSpread={30}
      animated={false}
      colors={['#c99a3d', '#4c9a6a', '#c65d4b']}
    >
      <div className="clipping" ref={clippingRef}>
        <VerdictStamp label={fake_news.label} />

        <div className="clipping__meta">
          <span className="clipping__meta-item">
            {new Date().toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "2-digit",
            })}
          </span>
          <span className="clipping__meta-dot">·</span>
          <span className="clipping__meta-item">{wordCount} words</span>
          {source_url && (
            <>
              <span className="clipping__meta-dot">·</span>
              <a
                className="clipping__meta-item clipping__meta-link"
                href={source_url}
                target="_blank"
                rel="noreferrer"
              >
                source ↗
              </a>
              <span className="clipping__meta-dot">·</span>
              <CredibilityBadge sourceUrl={source_url} />
            </>
          )}
        </div>

        {title && <h2 className="clipping__headline">{title}</h2>}

        <div className="clipping__gauges">
          <div className="gauge-block">
            <div className="gauge-block__label">Fake News Verdict</div>
            <ConfidenceBar
              leftLabel="Fake"
              rightLabel="Real"
              leftPct={fake_news.probabilities.Fake * 100}
              rightPct={fake_news.probabilities.Real * 100}
            />
          </div>
          <div className="gauge-block">
            <div className="gauge-block__label">
              Sentiment{" "}
              <span
                className={
                  sentiment.label === "POSITIVE"
                    ? "gauge-block__tag gauge-block__tag--pos"
                    : "gauge-block__tag gauge-block__tag--neg"
                }
              >
                {SENTIMENT_EMOJI[sentiment.label]} {sentiment.label}
              </span>
            </div>
            <ConfidenceBar
              leftLabel="Negative"
              rightLabel="Positive"
              leftPct={sentiment.probabilities.NEGATIVE * 100}
              rightPct={sentiment.probabilities.POSITIVE * 100}
            />
          </div>
        </div>

        {(fake_news_explanation || sentiment_explanation) && (
          <div className="clipping__explain">
            <div className="clipping__explain-header">
              <span className="clipping__explain-title">Why the model decided this</span>
              <div className="view-toggle" data-html2canvas-ignore="true">
                <button
                  className={view === "fake_news" ? "view-toggle__btn view-toggle__btn--active" : "view-toggle__btn"}
                  onClick={() => setView("fake_news")}
                >
                  Fake-news signal
                </button>
                <button
                  className={view === "sentiment" ? "view-toggle__btn view-toggle__btn--active" : "view-toggle__btn"}
                  onClick={() => setView("sentiment")}
                >
                  Sentiment signal
                </button>
              </div>
            </div>

            {/* Top Signal Words (LIME top 5) */}
            <SignalChips explanation={activeExplanation} />

            <HighlightedText text={content} explanation={activeExplanation} />

            <div className="legend">
              <span className="legend__swatch legend__swatch--pos" /> pushes toward Real / Positive
              <span className="legend__swatch legend__swatch--neg" /> pushes toward Fake / Negative
            </div>
          </div>
        )}

        {/* Save / Share action button */}
        <div className="clipping__actions" data-html2canvas-ignore="true">
          <button className="clipping__action-btn" onClick={exportPng}>
            💾 Save Clipping as Image (PNG)
          </button>
        </div>
      </div>
    </BorderGlow>
  );
}

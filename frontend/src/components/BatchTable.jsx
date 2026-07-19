import React from "react";
import BorderGlow from "./BorderGlow";

function Badge({ label }) {
  if (label === "Real" || label === "POSITIVE") {
    return <span className="badge badge--pos">{label}</span>;
  }
  if (label === "Fake" || label === "NEGATIVE") {
    return <span className="badge badge--neg">{label}</span>;
  }
  return <span className="badge">{label}</span>;
}

export default function BatchTable({ batch }) {
  if (!batch) return null;

  return (
    <BorderGlow
      backgroundColor="#1b2024"
      borderRadius={6}
      glowRadius={28}
      glowIntensity={0.7}
      edgeSensitivity={35}
      coneSpread={30}
      animated={false}
      colors={['#c99a3d', '#4c9a6a', '#c65d4b']}
    >
    <div className="ticker">
      <div className="ticker__header">
        <span className="clipping__explain-title">
          Batch results — {batch.total_rows} row{batch.total_rows === 1 ? "" : "s"}
        </span>
      </div>
      <div className="ticker__table-wrap">
        <table className="ticker__table">
          <thead>
            <tr>
              <th>#</th>
              <th>Title</th>
              <th>Fake News</th>
              <th>Confidence</th>
              <th>Sentiment</th>
              <th>Confidence</th>
            </tr>
          </thead>
          <tbody>
            {batch.results.map((row) => (
              <tr key={row.row_index} className={row.error ? "ticker__row--error" : ""}>
                <td className="ticker__mono">{row.row_index + 1}</td>
                <td className="ticker__title" title={row.content}>
                  {row.title || row.content.slice(0, 60) + "…"}
                </td>
                {row.error ? (
                  <td colSpan={4} className="ticker__error">
                    {row.error}
                  </td>
                ) : (
                  <>
                    <td>
                      <Badge label={row.fake_news.label} />
                    </td>
                    <td className="ticker__mono">{(row.fake_news.score * 100).toFixed(1)}%</td>
                    <td>
                      <Badge label={row.sentiment.label} />
                    </td>
                    <td className="ticker__mono">{(row.sentiment.score * 100).toFixed(1)}%</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </BorderGlow>
  );
}

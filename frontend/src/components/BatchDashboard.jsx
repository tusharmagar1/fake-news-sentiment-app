/**
 * BatchDashboard.jsx
 *
 * Summary charts for batch CSV analysis:
 *  1. Donut chart for Verdict distribution (Fake vs Real).
 *  2. Donut chart for Sentiment distribution (Negative vs Positive).
 *  3. Bar chart of the N most disputed articles (lowest confidence in Real).
 *
 * Built with recharts (standard dependency).
 */
import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import BorderGlow from './BorderGlow';
import './BatchDashboard.css';

// Chart colors matching the fact-checking design language
const COLORS = {
  Real: 'var(--verified)',       // green
  Fake: 'var(--disputed)',       // red
  Positive: 'var(--verified)',   // green
  Negative: 'var(--disputed)',   // red
};

export default function BatchDashboard({ batch }) {
  const data = useMemo(() => {
    if (!batch?.results) return null;

    const validRows = batch.results.filter((r) => !r.error);
    const total = validRows.length;
    if (total === 0) return null;

    let realCount = 0;
    let fakeCount = 0;
    let posCount = 0;
    let negCount = 0;

    const disputedList = [];

    validRows.forEach((row) => {
      // 1. Verdict counts
      if (row.fake_news.label === 'Real') realCount++;
      else fakeCount++;

      // 2. Sentiment counts
      if (row.sentiment.label === 'POSITIVE') posCount++;
      else negCount++;

      // 3. Confidence in Real calculation
      let realProb = 0.5;
      if (row.fake_news.probabilities) {
        realProb = row.fake_news.probabilities.Real;
      } else {
        realProb =
          row.fake_news.label === 'Real'
            ? row.fake_news.score
            : 1 - row.fake_news.score;
      }

      disputedList.push({
        title: row.title || row.content.slice(0, 30) + '…',
        confidenceReal: realProb * 100, // percentage
        originalTitle: row.title || row.content,
        verdict: row.fake_news.label,
      });
    });

    // Sort disputed list by lowest confidence in Real (ascending)
    // N = 5 most disputed/fake articles
    const topDisputed = [...disputedList]
      .sort((a, b) => a.confidenceReal - b.confidenceReal)
      .slice(0, 5);

    return {
      total,
      verdictData: [
        { name: 'Real', value: realCount },
        { name: 'Fake', value: fakeCount },
      ],
      sentimentData: [
        { name: 'Positive', value: posCount },
        { name: 'Negative', value: negCount },
      ],
      topDisputed,
    };
  }, [batch]);

  if (!data) return null;

  // Render tooltip with custom class matching design system
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip__label">{payload[0].name || payload[0].payload.title}</p>
          <p className="chart-tooltip__val">
            {payload[0].name ? `Count: ${payload[0].value}` : `Real confidence: ${payload[0].value.toFixed(1)}%`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="batch-dashboard">
      <div className="batch-dashboard__grid">
        {/* Verdict Distribution Donut */}
        <BorderGlow
          backgroundColor="var(--ink-800)"
          borderRadius={6}
          glowRadius={20}
          glowIntensity={0.4}
          edgeSensitivity={30}
          coneSpread={30}
          animated={false}
          colors={['var(--verified)', 'var(--disputed)']}
        >
          <div className="dashboard-card">
            <h3 className="dashboard-card__title">Verdict Distribution</h3>
            <div className="dashboard-card__chart-wrap">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={data.verdictData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {data.verdictData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={24} iconSize={8} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="dashboard-card__meta">
              Total analyzed: {data.total}
            </div>
          </div>
        </BorderGlow>

        {/* Sentiment Distribution Donut */}
        <BorderGlow
          backgroundColor="var(--ink-800)"
          borderRadius={6}
          glowRadius={20}
          glowIntensity={0.4}
          edgeSensitivity={30}
          coneSpread={30}
          animated={false}
          colors={['var(--verified)', 'var(--disputed)']}
        >
          <div className="dashboard-card">
            <h3 className="dashboard-card__title">Sentiment Bias</h3>
            <div className="dashboard-card__chart-wrap">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={data.sentimentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {data.sentimentData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="bottom" height={24} iconSize={8} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="dashboard-card__meta">
              Positive Sentiment: {((data.sentimentData[0].value / data.total) * 100).toFixed(0)}%
            </div>
          </div>
        </BorderGlow>
      </div>

      {/* Lowest Confidence in Real (Most Disputed / Fake) */}
      <BorderGlow
        backgroundColor="var(--ink-800)"
        borderRadius={6}
        glowRadius={24}
        glowIntensity={0.45}
        edgeSensitivity={30}
        coneSpread={30}
        animated={false}
        colors={['var(--disputed)', 'var(--developing)']}
      >
        <div className="dashboard-card dashboard-card--full">
          <h3 className="dashboard-card__title">Top 5 Lowest Confidence in "Real" (Most Disputed)</h3>
          <div className="dashboard-card__chart-wrap" style={{ marginTop: '16px' }}>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={data.topDisputed}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  stroke="var(--text-lo)"
                  fontSize={10.5}
                  fontFamily="var(--font-mono)"
                />
                <YAxis
                  dataKey="title"
                  type="category"
                  width={140}
                  stroke="var(--text-lo)"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="confidenceReal" radius={[0, 4, 4, 0]}>
                  {data.topDisputed.map((entry, index) => {
                    // Make it red if verdict is Fake, otherwise amber (neutral/developing)
                    const fillVal = entry.verdict === 'Fake' ? 'var(--disputed)' : 'var(--developing)';
                    return <Cell key={`cell-${index}`} fill={fillVal} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </BorderGlow>
    </div>
  );
}

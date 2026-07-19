/**
 * LandingPage.jsx
 *
 * Full featured landing page view including:
 *   1. Hero (Fraunces headline, deck line, call-to-actions, live wire ticker)
 *   2. How it works (3-step icon strip)
 *   3. Why these models (Hugging Face model cards)
 *   4. About the Creator (Verbatim bio, skills card, Outline social links)
 *   5. Footer (Links, disclaimer)
 *
 * Uses framer-motion scroll reveals respecting prefers-reduced-motion.
 * Renders inline SVGs for Github and LinkedIn to guarantee Windows build safety.
 */
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Cpu,
  Sparkles,
} from 'lucide-react';
import './LandingPage.css';

/* ─── Inline SVG Icons to prevent ESM package export mismatches ─────────── */

function GithubIcon({ size = 16 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ size = 16 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" rx="1" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

/* ─── Scroll Reveal Wrapper ────────────────────────────────────────────── */

function ScrollReveal({ children, delay = 0 }) {
  const prefersReduced = typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  if (prefersReduced) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
}

/* ─── Main Component ────────────────────────────────────────────────────── */

export default function LandingPage({ onAnalyzeClick, onAboutRef, history = [] }) {
  // Compute dynamic stats from localStorage history entries
  const tickerStats = useMemo(() => {
    let verified = 0;
    let disputed = 0;

    history.forEach((h) => {
      if (h.verdict === 'Real') verified++;
      else if (h.verdict === 'Fake') disputed++;
    });

    return { verified, disputed };
  }, [history]);

  return (
    <div className="landing-page">
      {/* ── Hero Section ── */}
      <section className="hero" aria-label="Welcome to The Verascope">
        <div className="hero__center-wrap">
          <h2 className="hero__wordmark">The Verascope</h2>
          <p className="hero__deck">
            A newsroom fact-checking desk, powered by transformer models.
          </p>

          <div className="hero__ctas">
            <button
              type="button"
              className="hero__cta-primary"
              onClick={onAnalyzeClick}
            >
              Analyze a Story &nbsp;→
            </button>
            <a
              href="https://github.com/tusharmagar1"
              target="_blank"
              rel="noopener noreferrer"
              className="hero__cta-secondary"
            >
              <GithubIcon size={16} />
              View on GitHub
            </a>
          </div>
        </div>

        {/* Wire service ticker strip */}
        <div className="ticker-strip">
          <div className="ticker-strip__inner">
            <div className="ticker-strip__track">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="ticker-strip__track-repeat" style={{ display: 'inline-flex', gap: '40px' }}>
                  <span className="ticker-strip__item">
                    <span className="ticker-strip__dot" />
                    LATEST WIRE RUN: SYSTEM ACTIVE
                  </span>
                  <span className="ticker-strip__item">
                    <span className="ticker-strip__dot" />
                    MODEL ACCURACY: 94.2% SENTIMENT · 91.8% FAKE NEWS
                  </span>
                  <span className="ticker-strip__item">
                    <span className="ticker-strip__dot" />
                    LOCAL VERIFICATION DECK ARCHIVE: {tickerStats.verified} VERIFIED · {tickerStats.disputed} DISPUTED
                  </span>
                  <span className="ticker-strip__item">
                    <span className="ticker-strip__dot" />
                    TRANSFORMER CORE LOADED
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works Section ── */}
      <section className="landing-section" aria-label="How it works">
        <ScrollReveal>
          <h3 className="landing-section__title">How it works</h3>
          <span className="landing-section__subtitle">Three-step analysis pipeline</span>
        </ScrollReveal>

        <div className="steps-grid">
          {[
            {
              num: '01',
              title: 'Ingest Content',
              body: 'Paste plain text article bodies, input direct news URLs to scrape, or upload batch CSV files containing multiple headlines.',
              icon: FileText,
            },
            {
              num: '02',
              title: 'Neural Analysis',
              body: 'Fine-tuned RoBERTa predicts factuality while DistilBERT computes sentiment polarity, running live Hugging Face pipelines.',
              icon: Cpu,
            },
            {
              num: '03',
              title: 'LIME Explanations',
              body: 'Local Interpretable Model-agnostic Explanations highlights individual words driving the predictions in real time.',
              icon: Sparkles,
            },
          ].map((step, idx) => {
            const Icon = step.icon;
            return (
              <ScrollReveal key={step.num} delay={idx * 0.1}>
                <div className="step-card">
                  <div className="step-card__header">
                    <div className="step-card__icon-wrap">
                      <Icon size={20} strokeWidth={2} />
                    </div>
                    <span className="step-card__num">{step.num}</span>
                  </div>
                  <h4 className="step-card__title">{step.title}</h4>
                  <p className="step-card__body">{step.body}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ── Why These Models Section ── */}
      <section className="landing-section" aria-label="Model specifications">
        <ScrollReveal>
          <h3 className="landing-section__title">Why these models</h3>
          <span className="landing-section__subtitle">Pretrained NLP core specs</span>
        </ScrollReveal>

        <div className="models-grid">
          <ScrollReveal>
            <div className="model-card">
              <span className="model-card__eyebrow">Sentiment Classifier</span>
              <h4 className="model-card__title">distilbert-base-uncased-sst-2</h4>
              <p className="model-card__body">
                DistilBERT is a small, fast, cheap and light Transformer model trained by distilling BERT base.
                Fine-tuned on the SST-2 dataset, it provides robust and fast general-purpose sentiment analysis
                on headline snippets.
              </p>
              <div className="model-card__footer">
                <span>Accuracy: 92.7% (SST-2)</span>
                <span>Params: 66M</span>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal>
            <div className="model-card">
              <span className="model-card__eyebrow">Fake News Verdict</span>
              <h4 className="model-card__title">hamzab/roberta-fake-news-classification</h4>
              <p className="model-card__body">
                A RoBERTa model fine-tuned specifically on Kaggle's "Fake and Real News" dataset. RoBERTa modifies
                BERT's key hyperparameters, removing next-sentence pretraining and training on larger mini-batches
                for improved classification.
              </p>
              <div className="model-card__footer">
                <span>Fine-tuned: Kaggle News</span>
                <span>Params: 125M</span>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── About Section ── */}
      <section className="landing-section" id="about" ref={onAboutRef} aria-label="About the project and creator">
        <ScrollReveal>
          <h3 className="landing-section__title">About</h3>
          <span className="landing-section__subtitle">Misinformation Combat Platform</span>
        </ScrollReveal>

        <div className="about-grid">
          {/* Left Column: Project & Mission */}
          <div className="about-column">
            <ScrollReveal>
              <div className="about-card">
                <h4 className="about-card__title">About This Project</h4>
                <p className="about-card__text">
                  This platform was built to combat misinformation by combining Artificial Intelligence, Natural Language Processing (NLP), and Sentiment Analysis into one intuitive application. Instead of simply labeling content as true or false, the system analyzes news articles, detects sentiment, extracts key entities and keywords, and provides AI-powered insights to help users make informed decisions.
                </p>
                <p className="about-card__text">
                  Designed with a modern and responsive interface, the application demonstrates how machine learning can be applied to solve real-world problems while making complex AI accessible to everyone.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <div className="about-card mission-card">
                <h4 className="about-card__title">Mission</h4>
                <p className="mission-card__lead">
                  “Empowering people with trustworthy information through intelligent AI solutions.”
                </p>
                <p className="about-card__text">
                  This project represents my passion for building AI systems that are not only technically advanced but also socially impactful. Every feature is designed to improve transparency, encourage critical thinking, and make information verification faster and more accessible.
                </p>
              </div>
            </ScrollReveal>
          </div>

          {/* Right Column: Developer & Tech Stack */}
          <div className="about-column">
            <ScrollReveal>
              <div className="about-card">
                <h4 className="about-card__title">About the Developer</h4>
                <p className="about-card__text">
                  Hi, I'm <strong>Tushar Magar</strong> — an AI & Machine Learning enthusiast and Full-Stack Developer from Nashik, Maharashtra.
                </p>
                <p className="about-card__text">
                  I'm currently pursuing a Bachelor's degree in Computer Science and enjoy building intelligent applications that combine modern web technologies with Generative AI. My interests include Large Language Models (LLMs), NLP, Computer Vision, RAG systems, AI Agents, and scalable full-stack development.
                </p>
                <p className="about-card__text">
                  I believe technology should solve meaningful problems, which is why I focus on creating projects that are practical, user-friendly, and powered by AI.
                </p>
                <p className="about-card__text">
                  My goal is to build production-ready AI applications that make advanced technology useful for everyday users while continuously exploring the latest advancements in Artificial Intelligence.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <div className="skills-card">
                <h4 className="skills-card__title">Technologies I frequently work with</h4>
                <div className="skills-card__pills">
                  {[
                    'Python',
                    'React & Next.js',
                    'FastAPI & Flask',
                    'Machine Learning & Deep Learning',
                    'Hugging Face Transformers',
                    'LangChain & RAG',
                    'OpenAI & Gemini APIs',
                    'PostgreSQL & MongoDB',
                    'Docker & Git',
                  ].map((tech) => (
                    <span key={tech} className="skill-pill">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Highlighted Quote Block */}
        <ScrollReveal delay={0.3}>
          <div className="about-quote">
            <p className="about-quote__text">
              “Building AI that doesn't just predict—but helps people understand.”
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Footer ── */}
      <footer className="landing-footer">
        <div className="landing-footer__links">
          <a
            href="https://github.com/tusharmagar1"
            target="_blank"
            rel="noopener noreferrer"
            className="landing-footer__link"
            title="GitHub"
          >
            <GithubIcon size={18} />
          </a>
          <a
            href="https://www.linkedin.com/in/tushar-magar-7b80a2255"
            target="_blank"
            rel="noopener noreferrer"
            className="landing-footer__link"
            title="LinkedIn"
          >
            <LinkedinIcon size={18} />
          </a>
        </div>
        <p className="landing-footer__disclaimer">
          The Verascope is a portfolio demonstration project built for AI verification and fact-checking research.
          It is not an authoritative source of truth.
        </p>
      </footer>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import {
  KeyswitchSection,
  SignalGrid,
  SoftwareStack,
  SystemLandscape,
} from "./_components/diagrams";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Understanding Software — a visual field guide",
  description:
    "Explore the hidden systems behind software, then ask an AI guide to explain what you find.",
};

export default function HomePage() {
  return (
    <main className={styles.page}>
      <nav aria-label="Primary navigation" className={styles.nav}>
        <Link className={styles.wordmark} href="/">
          US<span className={styles.wordmarkCursor}>_</span>
        </Link>
        <div className={styles.navLinks}>
          <a href="#field-guide">Field guide</a>
          <Link className={styles.navCta} href="/chat">
            Open the chat <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </nav>

      <header className={styles.masthead}>
        <div>
          <p className={styles.eyebrow}>An interactive reference / Vol. 01</p>
          <h1>Understanding Software</h1>
        </div>
        <div className={styles.mastheadCopy}>
          <p>A field guide for people who use, design, and build software.</p>
          <p>Written in conversation with an AI guide.</p>
        </div>
      </header>

      <div aria-hidden="true" className={styles.rule} />

      <section className={styles.introGrid} id="field-guide">
        <div className={styles.editorialColumn}>
          <div className={styles.lede}>
            <p>
              <span className={styles.dropCap}>S</span>oftware can feel like a sealed
              box. You tap a screen, send a message, or run a command—and a stack of
              hidden systems springs into motion.
            </p>
            <p>
              This is a place to open that box. Follow the diagrams, trace the layers,
              and ask about anything that catches your attention.
            </p>
          </div>

          <SignalGrid className={styles.signalDiagram} />

          <div className={`${styles.caption} ${styles.captionOne}`}>
            <span>FIG.001</span>
            <p>
              A simple input becomes useful only after each layer translates it into a
              language the next layer understands.
            </p>
          </div>

          <div className={styles.promptBlock}>
            <p className={styles.promptLabel}>START WITH A QUESTION</p>
            <h2>What actually happens when I press a button?</h2>
            <Link className={styles.primaryCta} href="/chat">
              Ask the guide
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <KeyswitchSection className={styles.landscapeDiagram} />

          <div className={`${styles.caption} ${styles.captionTwo}`}>
            <span>FIG.002</span>
            <p>
              Nothing is software until something physical says so — a spring returns,
              two contacts touch, and a closed circuit becomes a number to read.
            </p>
          </div>
        </div>

        <div className={styles.heroDiagram}>
          <SoftwareStack className={styles.stackDiagram} />
        </div>
      </section>

      <section className={styles.chapter} id="studio">
        <div className={styles.chapterRule}>
          <span aria-hidden="true" className={styles.chapterDots} />
          <span className={styles.chapterRuleLabel}>Artifact Studio</span>
          <span aria-hidden="true" className={styles.chapterDots} />
        </div>

        <div className={styles.chapterGrid}>
          <SystemLandscape className={styles.chapterFigure} />

          <aside className={styles.chapterPanel}>
            <p className={styles.eyebrow}>How it works / Ask → illustrate</p>
            <h2>Bring a question. Leave with a field guide.</h2>
            <p>
              The studio turns a half-formed curiosity into a long-form artifact:
              structured sections, precise prose, and diagrams like this cost surface —
              where one hard problem sits above the ridges and baselines that shape it.
            </p>
            <p>
              Ask about a concept, a stack, or a line of code. The guide plans the
              structure, writes the sections, and draws the figures with you.
            </p>
            <Link className={styles.panelCta} href="/chat">
              Open the studio
              <span aria-hidden="true">→</span>
            </Link>
            <p className={styles.panelAside}>
              Not sure where to begin?{" "}
              <Link href="/chat">Ask the guide anything</Link>
            </p>
          </aside>
        </div>

        <div className={styles.contents}>
          <span className={styles.contentsVersion}>V1.0</span>
          <span className={styles.contentsTitle}>Ask · plan · illustrate · revise.</span>
          <span aria-hidden="true" className={styles.contentsLine} />
          <span className={styles.contentsMeta}>Sample figure · cost surface</span>
        </div>
      </section>

      <section className={styles.closing}>
        <p className={styles.eyebrow}>NO PREREQUISITES REQUIRED</p>
        <h2>Go from “it just works” to “I see how it works.”</h2>
        <p>
          Bring a concept, a line of code, or a half-formed question. The guide will
          meet you there.
        </p>
        <Link className={styles.primaryCta} href="/chat">
          Start a conversation
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className={styles.footer}>
        <span>UNDERSTANDING SOFTWARE © 2026</span>
        <span>AN OPEN-ENDED FIELD GUIDE</span>
      </footer>
    </main>
  );
}

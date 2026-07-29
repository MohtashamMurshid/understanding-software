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

          <SystemLandscape className={styles.landscapeDiagram} />

          <div className={`${styles.caption} ${styles.captionTwo}`}>
            <span>FIG.002</span>
            <p>
              Software is less like a single machine and more like a landscape of
              decisions, dependencies, and feedback loops.
            </p>
          </div>
        </div>

        <div className={styles.heroDiagram}>
          <SoftwareStack className={styles.stackDiagram} />
        </div>
      </section>

      <section className={styles.chapter} id="chapter-01">
        <div className={styles.chapterRule}>
          <span aria-hidden="true" className={styles.chapterDots} />
          <span className={styles.chapterRuleLabel}>Understanding Software</span>
          <span aria-hidden="true" className={styles.chapterDots} />
        </div>

        <div className={styles.chapterGrid}>
          <KeyswitchSection className={styles.chapterFigure} />

          <aside className={styles.chapterPanel}>
            <p className={styles.eyebrow}>Chapter 01 / Input</p>
            <h2>Nothing is software until something physical says so.</h2>
            <p>
              Every program begins outside itself: a spring returns, two contacts touch,
              and a circuit that was open is briefly closed. Only then does a number
              exist for software to read.
            </p>
            <p>
              This chapter follows that number from the board to the screen — and back
              out to your eye.
            </p>
            <Link className={styles.panelCta} href="/chat">
              Read chapter 01
              <span aria-hidden="true">→</span>
            </Link>
            <p className={styles.panelAside}>
              Rather start with a question?{" "}
              <Link href="/chat">Ask the guide instead</Link>
            </p>
          </aside>
        </div>

        <div className={styles.contents}>
          <span className={styles.contentsVersion}>V1.0</span>
          <span className={styles.contentsTitle}>Table of contents.</span>
          <span aria-hidden="true" className={styles.contentsLine} />
          <span className={styles.contentsMeta}>Progress · 04 figures</span>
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

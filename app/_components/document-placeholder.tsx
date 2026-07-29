"use client";

import { DotmSquare3 } from "@/components/ui/dotm-square-3";
import styles from "./document-placeholder.module.css";

type DocumentPlaceholderProps = {
  readonly busy: boolean;
};

/**
 * Empty manuscript canvas shown until a real artifact plan arrives —
 * no sample chapter text, only structure and status.
 */
export function DocumentPlaceholder({ busy }: DocumentPlaceholderProps) {
  return (
    <article
      aria-busy={busy}
      aria-label={busy ? "Composing chapter" : "Empty chapter"}
      className={styles.sheet}
    >
      <header className={styles.masthead}>
        <p className={styles.kicker}>UNDERSTANDING SOFTWARE</p>
        <div className={styles.titleBlock} aria-hidden="true">
          <span className={`${styles.bar} ${styles.titleWide}`} />
          <span className={`${styles.bar} ${styles.titleMid}`} />
        </div>
        <div className={styles.deckBlock} aria-hidden="true">
          <span className={`${styles.bar} ${styles.deckWide}`} />
          <span className={`${styles.bar} ${styles.deckShort}`} />
        </div>
        <div className={styles.byline} aria-hidden="true">
          <span className={styles.chip} />
          <span className={styles.chip} />
          <span className={styles.chip} />
        </div>
      </header>

      <div className={styles.status}>
        <DotmSquare3
          aria-label={busy ? "Working" : "Idle"}
          dotSize={2}
          size={22}
        />
        <div>
          <p className={styles.statusLabel}>
            {busy ? "Composing" : "Ready"}
          </p>
          <p className={styles.statusCopy}>
            {busy
              ? "Planning sections and figures for your chapter."
              : "Your field guide will assemble here."}
          </p>
        </div>
      </div>

      <div className={styles.sections} aria-hidden="true">
        {PLACEHOLDER_SECTIONS.map((section) => (
          <div className={styles.section} key={section.id}>
            <div className={styles.sectionIndex}>
              <span>{section.n}</span>
              <span className={styles.indexLine} />
              <span className={styles.sectionKind}>{section.kind}</span>
            </div>
            <div className={styles.sectionBody}>
              <span className={`${styles.bar} ${styles.headingBar}`} />
              <span className={`${styles.bar} ${styles.planBar}`} />
              <div className={styles.lines}>
                <span className={styles.bar} />
                <span className={`${styles.bar} ${styles.line92}`} />
                <span className={`${styles.bar} ${styles.line78}`} />
                <span className={`${styles.bar} ${styles.line54}`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

const PLACEHOLDER_SECTIONS = [
  { id: "a", n: "01", kind: "opening" },
  { id: "b", n: "02", kind: "body" },
  { id: "c", n: "03", kind: "closing" },
] as const;

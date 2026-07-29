"use client";

import shared from "./artifact-studio.module.css";
import styles from "./studio-empty.module.css";

export const SUGGESTED_PROMPTS = [
  "How does a database index work?",
  "What happens when I type a URL?",
  "Explain a compiler from first principles.",
] as const;

/** Centered brand block for the idle chat stage (composer lives in the shell). */
export function ChatEmpty() {
  return (
    <div className={styles.chatStage}>
      <div className={styles.chatCenter}>
        <a className={`${shared.brand} ${styles.chatBrand}`} href="/">
          US<span aria-hidden="true">_</span>
        </a>
        <h1 className={styles.chatTitle}>Understanding Software</h1>
        <p className={styles.chatLede}>
          Ask a question. Leave with a field guide.
        </p>
      </div>
    </div>
  );
}

export function SuggestionChips({
  onPrompt,
}: {
  readonly onPrompt: (prompt: string) => void;
}) {
  return (
    <ul className={styles.chips}>
      {SUGGESTED_PROMPTS.map((prompt) => (
        <li key={prompt}>
          <button onClick={() => onPrompt(prompt)} type="button">
            {prompt}
          </button>
        </li>
      ))}
    </ul>
  );
}

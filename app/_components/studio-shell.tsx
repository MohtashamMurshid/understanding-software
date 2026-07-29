"use client";

import { PlusIcon } from "lucide-react";
import shared from "./artifact-studio.module.css";
import { ArticleArtifact } from "./article-artifact";
import { DocumentPlaceholder } from "./document-placeholder";
import { ChatEmpty, SuggestionChips } from "./studio-empty";
import type { StudioModel } from "./studio-model";
import {
  AgentStrip,
  Breadcrumb,
  Composer,
  Conversation,
  DocumentActions,
  ErrorNotice,
} from "./studio-parts";
import styles from "./studio-shell.module.css";

/** Centered chat when idle; slides into rail + document once a prompt starts. */
export function StudioShell({ model }: { readonly model: StudioModel }) {
  const isIdle = model.messages.length === 0 && !model.isBusy;

  return (
    <main
      className={`${shared.tokens} ${styles.shell} ${
        isIdle ? styles.shellIdle : styles.shellSplit
      }`}
    >
      <aside className={styles.rail}>
        <header className={styles.railHeader}>
          <a className={shared.brand} href="/">
            US_
          </a>
          <button
            aria-label="Start a new document"
            className={shared.iconButton}
            onClick={model.onReset}
            type="button"
          >
            <PlusIcon />
          </button>
        </header>

        <div className={styles.agentSlot}>
          <AgentStrip busy={model.isBusy} />
        </div>

        <div className={styles.feed}>
          {isIdle ? <ChatEmpty /> : <Conversation model={model} />}
        </div>

        <ErrorNotice message={model.errorMessage} />

        <div className={styles.composer}>
          <div className={styles.composerInner}>
            <Composer model={model} />
            {isIdle ? <SuggestionChips onPrompt={model.onPrompt} /> : null}
          </div>
        </div>
      </aside>

      <section aria-hidden={isIdle} className={styles.workspace}>
        <header className={styles.workspaceHeader}>
          <Breadcrumb model={model} />
          <div className={styles.workspaceTools}>
            <DocumentActions model={model} />
          </div>
        </header>
        <div className={styles.scroll}>
          <div className={styles.page}>
            {model.artifact ? (
              <ArticleArtifact artifact={model.artifact} />
            ) : (
              <DocumentPlaceholder busy={model.isBusy} />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

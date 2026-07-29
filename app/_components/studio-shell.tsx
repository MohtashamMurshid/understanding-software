"use client";

import { PlusIcon } from "lucide-react";
import shared from "./artifact-studio.module.css";
import { ArticleArtifact } from "./article-artifact";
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

/** Conversation lives in a fixed rail; the document takes the remaining room. */
export function StudioShell({ model }: { readonly model: StudioModel }) {
  return (
    <main className={`${shared.tokens} ${styles.shell}`}>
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

        <AgentStrip busy={model.isBusy} />

        <div className={styles.feed}>
          <Conversation model={model} />
        </div>

        <ErrorNotice message={model.errorMessage} />

        <div className={styles.composer}>
          <Composer model={model} />
        </div>
      </aside>

      <section className={styles.workspace}>
        <header className={styles.workspaceHeader}>
          <Breadcrumb model={model} />
          <DocumentActions model={model} />
        </header>
        <div className={styles.scroll}>
          <div className={styles.page}>
            <ArticleArtifact artifact={model.artifact} />
          </div>
        </div>
      </section>
    </main>
  );
}

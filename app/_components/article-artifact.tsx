"use client";

import { useEffect, useRef, useState } from "react";
import type {
  Artifact,
  ArtifactFigurePlan,
  ArtifactFigureState,
  ArtifactSectionState,
} from "@/lib/artifact-schema";
import styles from "./article-artifact.module.css";

export function ArticleArtifact({ artifact }: { readonly artifact: Artifact }) {
  const sectionStates = new Map(
    artifact.sectionStates.map((state) => [state.sectionId, state]),
  );
  const figurePlans = new Map(
    artifact.figures.map((figure) => [figure.id, figure]),
  );
  const figureStates = new Map(
    artifact.figureStates.map((state) => [state.figureId, state]),
  );
  const isGenerating =
    artifact.generation.phase === "planning" ||
    artifact.generation.phase === "drafting";

  return (
    <article aria-busy={isGenerating} className={styles.article}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>{artifact.kicker}</p>
        <h1>{artifact.title}</h1>
        <p className={styles.deck}>{artifact.deck}</p>
        <div className={styles.byline}>
          <span>{artifact.readingTime}</span>
          <span>
            {artifact.sections.length} {pluralize("SECTION", artifact.sections.length)}
          </span>
          <span>
            {artifact.figures.length} {pluralize("FIGURE", artifact.figures.length)}
          </span>
        </div>
      </header>

      <div className={styles.sections}>
        {artifact.sections.map((section) => {
          const state = sectionStates.get(section.id) ?? {
            artifactId: artifact.id,
            sectionId: section.id,
            status: "queued" as const,
            content: "",
          };
          return (
            <section className={styles.section} key={section.id}>
              <div className={styles.sectionIndex}>
                <span>{section.eyebrow}</span>
                <span aria-hidden="true" className={styles.indexLine} />
                <span className={styles.sectionKind}>{section.kind}</span>
              </div>
              <div className={styles.sectionBody}>
                <h2>{section.heading}</h2>
                <div className={styles.sectionPlan}>
                  <span>{statusLabel(state.status)}</span>
                  <p>{section.purpose}</p>
                </div>
                <SmoothSectionContent state={state} />
                {section.figureIds.map((figureId) => {
                  const plan = figurePlans.get(figureId);
                  if (!plan) return null;
                  return (
                    <ArtifactFigure
                      key={figureId}
                      plan={plan}
                      state={
                        figureStates.get(figureId) ?? {
                          artifactId: artifact.id,
                          figureId,
                          status: "queued",
                        }
                      }
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <footer className={styles.articleFooter}>
        <span>{artifact.generation.phase === "complete" ? "END NOTE" : "IN PROGRESS"}</span>
        <p>{artifact.generation.message}</p>
      </footer>
    </article>
  );
}

function SmoothSectionContent({
  state,
}: {
  readonly state: ArtifactSectionState;
}) {
  const content = useSmoothText(state.content, state.status === "streaming");
  const blocks = content.split(/\n\s*\n/).filter(Boolean);

  if (state.status === "queued" && content.length === 0) {
    return <TextSkeleton />;
  }

  if (state.status === "error") {
    return <p className={styles.generationError}>{state.error}</p>;
  }

  return (
    <div className={styles.streamContent}>
      {blocks.map((block, index) =>
        block.startsWith("> ") ? (
          <blockquote key={index}>{block.slice(2)}</blockquote>
        ) : (
          <p key={index}>{block}</p>
        ),
      )}
      {state.status === "streaming" ? (
        <span aria-hidden="true" className={styles.streamCaret} />
      ) : null}
    </div>
  );
}

function ArtifactFigure({
  plan,
  state,
}: {
  readonly plan: ArtifactFigurePlan;
  readonly state: ArtifactFigureState;
}) {
  return (
    <figure className={styles.figure}>
      <div
        className={`${styles.imageFrame} ${
          state.status !== "complete" ? styles.imageSkeleton : ""
        }`}
        style={{ aspectRatio: figureAspectRatio(plan.aspectRatio) }}
      >
        {state.status === "complete" && state.url ? (
          <img alt={plan.alt} src={state.url} />
        ) : (
          <div className={styles.figureLoading}>
            <span>FIG. {plan.id.toUpperCase()}</span>
            <strong>{statusLabel(state.status)}</strong>
            <p>{plan.purpose}</p>
          </div>
        )}
      </div>
      <figcaption>
        <span>FIG. {plan.id.toUpperCase()}</span>
        <div>
          <p>{state.status === "error" ? state.error : plan.caption}</p>
          <details className={styles.figurePlan}>
            <summary>View figure plan</summary>
            <p>{plan.purpose}</p>
            <code>{plan.prompt}</code>
          </details>
        </div>
      </figcaption>
    </figure>
  );
}

function TextSkeleton() {
  return (
    <div aria-label="Section queued" className={styles.textSkeleton}>
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

function useSmoothText(target: string, enabled: boolean): string {
  const [displayed, setDisplayed] = useState(target);
  const displayedRef = useRef(target);
  const targetRef = useRef(target);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = target;
    if (!enabled) {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      displayedRef.current = target;
      setDisplayed(target);
      return;
    }

    if (!target.startsWith(displayedRef.current)) {
      displayedRef.current = "";
      setDisplayed("");
    }

    if (frameRef.current !== null) return;
    const tick = () => {
      const current = displayedRef.current;
      const desired = targetRef.current;
      if (current.length >= desired.length) {
        frameRef.current = null;
        return;
      }

      const backlog = desired.length - current.length;
      const step =
        backlog > 240 ? Math.ceil(backlog / 12) : backlog > 80 ? 8 : backlog > 24 ? 4 : 2;
      const next = desired.slice(0, Math.min(desired.length, current.length + step));
      displayedRef.current = next;
      setDisplayed(next);
      frameRef.current = window.requestAnimationFrame(tick);
    };
    frameRef.current = window.requestAnimationFrame(tick);
  }, [enabled, target]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    },
    [],
  );

  return enabled ? displayed : target;
}

function figureAspectRatio(value: ArtifactFigurePlan["aspectRatio"]) {
  if (value === "portrait") return "2 / 3";
  if (value === "square") return "1 / 1";
  return "3 / 2";
}

function statusLabel(status: ArtifactSectionState["status"] | ArtifactFigureState["status"]) {
  if (status === "queued") return "Queued";
  if (status === "streaming") return "Writing";
  if (status === "generating") return "Rendering";
  if (status === "complete") return "Complete";
  return "Needs attention";
}

function pluralize(word: string, count: number) {
  if (count === 1) return word;
  return `${word}${word === word.toUpperCase() ? "S" : "s"}`;
}

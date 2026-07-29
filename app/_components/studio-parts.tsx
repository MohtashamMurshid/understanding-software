"use client";

import {
  ArrowUpIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  ImageIcon,
  XIcon,
} from "lucide-react";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { DotmSquare3 } from "@/components/ui/dotm-square-3";
import type { Artifact } from "@/lib/artifact-schema";
import { artifactFromMessage } from "@/lib/field-guide-message";
import { AgentMessage } from "./agent-message";
import styles from "./artifact-studio.module.css";
import type { StudioModel } from "./studio-model";

export function AgentStrip({ busy }: { readonly busy: boolean }) {
  return (
    <div className={styles.agentStrip}>
      <span className={styles.agentStack}>
        <span>A</span>
        <span>I</span>
      </span>
      <span>AI SDK · Next.js route</span>
      <span className={busy ? styles.statusBusy : styles.statusReady} />
    </div>
  );
}

export function Conversation({ model }: { readonly model: StudioModel }) {
  if (model.messages.length === 0) {
    return model.isBusy ? <WorkingIndicator /> : null;
  }

  const entries = model.messages.map((message) => ({
    artifact: artifactFromMessage(message),
    message,
  }));
  const latestArtifactIndex = entries.findLastIndex(
    ({ artifact }) => artifact !== undefined,
  );

  return (
    <div className={styles.richActivity}>
      {entries.map(({ artifact, message }, index) => {
        const isLatestArtifact = index === latestArtifactIndex;
        return (
          <div className={styles.messageFrame} key={message.id}>
            <AgentMessage
              isStreaming={
                model.status === "streaming" && index === model.messages.length - 1
              }
              message={message}
            />
            {artifact &&
            isLatestArtifact &&
            artifact.generation.phase !== "complete" ? (
              <ArtifactActivity artifact={artifact} />
            ) : null}
            {artifact &&
            isLatestArtifact &&
            artifact.generation.phase === "complete" ? (
              <div className={styles.artifactReady}>
                <CheckIcon />
                <span>
                  <strong>Artifact assembled</strong>
                  <small>Document ready in the canvas</small>
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
      {model.isBusy && !artifactFromMessage(model.messages.at(-1)!) ? (
        <WorkingIndicator />
      ) : null}
    </div>
  );
}

function ArtifactActivity({
  artifact,
}: {
  readonly artifact: Artifact;
}) {
  const sectionStates = new Map(
    artifact.sectionStates.map((state) => [state.sectionId, state]),
  );
  const figureStates = new Map(
    artifact.figureStates.map((state) => [state.figureId, state]),
  );
  const completedSections = artifact.sectionStates.filter(
    (state) => state.status === "complete",
  ).length;
  const completedFigures = artifact.figureStates.filter(
    (state) => state.status === "complete",
  ).length;
  const completedWork = completedSections + completedFigures;
  const totalWork = artifact.sections.length + artifact.figures.length;
  const progress = totalWork === 0 ? 0 : (completedWork / totalWork) * 100;
  const activeWork = [
    ...artifact.sections.flatMap((section) => {
      const status = sectionStates.get(section.id)?.status ?? "queued";
      return status === "streaming" || status === "error"
        ? [
            {
              icon: FileTextIcon,
              id: `section:${section.id}`,
              label: section.heading,
              status,
            },
          ]
        : [];
    }),
    ...artifact.figures.flatMap((figure) => {
      const status = figureStates.get(figure.id)?.status ?? "queued";
      return status === "generating" || status === "error"
        ? [
            {
              icon: ImageIcon,
              id: `figure:${figure.id}`,
              label: `Figure · ${figure.id}`,
              status,
            },
          ]
        : [];
    }),
  ].slice(0, 2);
  const nextSection = artifact.sections.find(
    (section) => sectionStates.get(section.id)?.status === "queued",
  );

  return (
    <div className={styles.runActivity}>
      <div className={styles.runActivityHeader}>
        <span>Building artifact · v{artifact.version}</span>
        <span>
          {completedWork}/{totalWork} ready
        </span>
      </div>
      <div
        aria-label={`${completedWork} of ${totalWork} artifact parts complete`}
        aria-valuemax={totalWork}
        aria-valuemin={0}
        aria-valuenow={completedWork}
        className={styles.runProgress}
        role="progressbar"
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <p aria-live="polite" className={styles.runActivityMessage}>
        {artifact.generation.message}
      </p>
      <div className={styles.runActivityList}>
        {activeWork.map(({ icon: Icon, id, label, status }) => (
          <div className={styles.runActivityItem} key={id}>
            <span className={styles.runActivityIcon}>
              <Icon />
            </span>
            <span className={styles.runActivityCopy}>
              <strong>{label}</strong>
              <small>{statusLabel(status)}</small>
            </span>
          </div>
        ))}
        {activeWork.length === 0 && nextSection ? (
          <div className={styles.runActivityItem}>
            <span className={styles.runActivityIcon}>
              <FileTextIcon />
            </span>
            <span className={styles.runActivityCopy}>
              <strong>{nextSection.heading}</strong>
              <small>Preparing next section</small>
            </span>
          </div>
        ) : null}
      </div>
      <details className={styles.runOutline}>
        <summary>
          View outline · {artifact.sections.length}{" "}
          {artifact.sections.length === 1 ? "section" : "sections"}
        </summary>
        <ol>
          {artifact.sections.map((section) => {
            const status = sectionStates.get(section.id)?.status ?? "queued";
          return (
              <li key={section.id}>
                <span>{section.heading}</span>
                <small>{statusLabel(status)}</small>
              </li>
          );
          })}
        </ol>
      </details>
    </div>
  );
}

function statusLabel(status: string) {
  if (status === "streaming") return "Writing in the document";
  if (status === "generating") return "Rendering figure";
  if (status === "complete") return "Ready";
  if (status === "error") return "Needs attention";
  return "Queued";
}

export function Composer({ model }: { readonly model: StudioModel }) {
  return (
    <PromptInput className={styles.prompt} onSubmit={model.onSubmit}>
      <PromptInputTextarea
        className={styles.promptTextarea}
        placeholder="Describe the chapter you want…"
      />
      <div className={styles.promptFooter}>
        <span>⌘ ↵ to send</span>
        <PromptInputSubmit
          className={styles.submit}
          onStop={model.onCancel}
          status={model.status}
        >
          <ArrowUpIcon />
        </PromptInputSubmit>
      </div>
    </PromptInput>
  );
}

export function ErrorNotice({ message }: { readonly message: string | undefined }) {
  if (!message) return null;
  return (
    <div className={styles.error}>
      <XIcon />
      <span>{message}</span>
    </div>
  );
}

export function DocumentActions({ model }: { readonly model: StudioModel }) {
  return (
    <div className={styles.docActions}>
      <button disabled={!model.canExport} onClick={model.onCopy} type="button">
        {model.copied ? <CheckIcon /> : <CopyIcon />}
        <span>{model.copied ? "Copied" : "Copy"}</span>
      </button>
      <button disabled={!model.canExport} onClick={model.onDownload} type="button">
        <DownloadIcon />
        <span>Export .md</span>
      </button>
      <button
        disabled={!model.canExport}
        onClick={model.onDownloadDocx}
        type="button"
      >
        <FileTextIcon />
        <span>Export .docx</span>
      </button>
    </div>
  );
}

export function Breadcrumb({ model }: { readonly model: StudioModel }) {
  const title = model.artifact?.title ?? "Untitled";
  return (
    <div className={styles.breadcrumb}>
      <span className={styles.breadcrumbPath}>
        {model.chapterLabel} / {title}
      </span>
    </div>
  );
}

function WorkingIndicator() {
  return (
    <div className={styles.working}>
      <DotmSquare3 aria-label="Working" dotSize={2} size={18} />
      <p>The studio is working…</p>
    </div>
  );
}

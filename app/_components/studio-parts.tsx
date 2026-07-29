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

  return (
    <div className={styles.richActivity}>
      {model.messages.map((message, index) => {
        const artifact = artifactFromMessage(message);
        return (
          <div className={styles.messageFrame} key={message.id}>
            <AgentMessage
              isStreaming={
                model.status === "streaming" && index === model.messages.length - 1
              }
              message={message}
            />
            {artifact ? <ArtifactActivity artifact={artifact} /> : null}
            {artifact?.generation.phase === "complete" ? (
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

  return (
    <div className={styles.runActivity}>
      <div className={styles.runActivityHeader}>
        <span>Artifact plan · v{artifact.version}</span>
        <span>{artifact.generation.phase}</span>
      </div>
      <div className={styles.runActivityList}>
        {artifact.sections.map((section) => {
          const status = sectionStates.get(section.id)?.status ?? "queued";
          return (
            <div className={styles.runActivityItem} key={section.id}>
              <span className={styles.runActivityIcon}>
                <FileTextIcon />
              </span>
              <span className={styles.runActivityCopy}>
                <strong>{section.heading}</strong>
                <small>{section.purpose}</small>
              </span>
              <span className={styles.runActivityStatus}>{status}</span>
            </div>
          );
        })}
        {artifact.figures.map((figure) => {
          const status = figureStates.get(figure.id)?.status ?? "queued";
          return (
            <div className={styles.runActivityItem} key={figure.id}>
              <span className={styles.runActivityIcon}>
                <ImageIcon />
              </span>
              <span className={styles.runActivityCopy}>
                <strong>Figure · {figure.id}</strong>
                <small>{figure.purpose}</small>
              </span>
              <span className={styles.runActivityStatus}>{status}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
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

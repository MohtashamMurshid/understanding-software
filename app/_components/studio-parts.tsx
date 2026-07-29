"use client";

import type { HandleMessageStreamEvent } from "eve/client";
import {
  ArrowUpIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  XIcon,
} from "lucide-react";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { DotmSquare3 } from "@/components/ui/dotm-square-3";
import { AgentMessage } from "./agent-message";
import styles from "./artifact-studio.module.css";
import type { StudioModel } from "./studio-model";

const SUGGESTED_PROMPTS = [
  "How does a database index work?",
  "What happens when I type a URL?",
  "Explain a compiler from first principles.",
];

export function AgentStrip({ busy }: { readonly busy: boolean }) {
  return (
    <div className={styles.agentStrip}>
      <span className={styles.agentStack}>
        <span>O</span>
        <span>W</span>
        <span>I</span>
      </span>
      <span>Orchestrator · Writer · Image</span>
      <span className={busy ? styles.statusBusy : styles.statusReady} />
    </div>
  );
}

export function Conversation({ model }: { readonly model: StudioModel }) {
  if (model.messages.length === 0) {
    return (
      <>
        <Welcome onPrompt={model.onPrompt} />
        {model.isBusy ? <WorkingIndicator /> : null}
      </>
    );
  }
  return (
    <div className={styles.richActivity}>
      {model.messages.map((message, index) => (
        <div className={styles.messageFrame} key={message.id}>
          <AgentMessage
            canRespond={!model.isBusy}
            isStreaming={
              model.status === "streaming" && index === model.messages.length - 1
            }
            message={message}
            onInputResponses={model.onInputResponses}
          />
          {message.metadata?.result ? (
            <div className={styles.artifactReady}>
              <CheckIcon />
              <span>
                <strong>Artifact assembled</strong>
                <small>Document ready in the canvas</small>
              </span>
            </div>
          ) : null}
        </div>
      ))}
      <RunActivity events={model.events} />
      {model.isBusy && !hasPendingActivity(model.events) ? (
        <WorkingIndicator />
      ) : null}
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
      <button onClick={model.onCopy} type="button">
        {model.copied ? <CheckIcon /> : <CopyIcon />}
        <span>{model.copied ? "Copied" : "Copy"}</span>
      </button>
      <button onClick={model.onDownload} type="button">
        <DownloadIcon />
        <span>Export .md</span>
      </button>
    </div>
  );
}

export function Breadcrumb({ model }: { readonly model: StudioModel }) {
  return (
    <div className={styles.breadcrumb}>
      <span className={styles.breadcrumbPath}>
        {model.chapterLabel} / {model.artifact.title}
      </span>
    </div>
  );
}

function Welcome({ onPrompt }: { readonly onPrompt: (prompt: string) => void }) {
  return (
    <div className={styles.welcome}>
      <p className={styles.overline}>CREATE AN ILLUSTRATED CHAPTER</p>
      <h1>Turn a question into a document.</h1>
      <p>
        A writer develops the explanation while a GPT Image 2 agent creates the
        figures. The orchestrator assembles both here.
      </p>
      <div className={styles.suggestions}>
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button key={prompt} onClick={() => onPrompt(prompt)} type="button">
            {prompt}
            <ArrowUpIcon />
          </button>
        ))}
      </div>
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

type RunItemStatus = "running" | "completed" | "failed" | "rejected";

type RunItem = {
  readonly id: string;
  readonly kind: "subagent" | "tool" | "skill";
  readonly label: string;
  readonly owner: string;
  readonly status: RunItemStatus;
};

function RunActivity({
  events,
}: {
  readonly events: readonly HandleMessageStreamEvent[];
}) {
  const items = deriveLatestRunItems(events);
  if (items.length === 0) return null;

  return (
    <section aria-label="Agent run activity" className={styles.runActivity}>
      <div className={styles.runActivityHeader}>
        <span>Agent run</span>
        <span>{items.some((item) => item.status === "running") ? "Live" : "Complete"}</span>
      </div>
      <div className={styles.runActivityList}>
        {items.map((item) => (
          <div className={styles.runActivityItem} key={item.id}>
            <RunStatus status={item.status} />
            <span className={styles.runActivityCopy}>
              <strong>{item.label}</strong>
              <small>
                {item.kind === "subagent"
                  ? `Subagent · ${item.owner}`
                  : item.kind === "skill"
                    ? `Skill · ${item.owner}`
                    : `Tool · ${item.owner}`}
              </small>
            </span>
            <span className={styles.runActivityStatus}>{item.status}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function RunStatus({ status }: { readonly status: RunItemStatus }) {
  if (status === "running") {
    return (
      <span className={styles.runActivityIcon}>
        <DotmSquare3 aria-label="Running" dotSize={1.5} size={14} />
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className={styles.runActivityIcon}>
        <CheckIcon aria-label="Completed" />
      </span>
    );
  }
  return (
    <span className={styles.runActivityIcon}>
      <XIcon aria-label={status === "rejected" ? "Rejected" : "Failed"} />
    </span>
  );
}

function hasPendingActivity(events: readonly HandleMessageStreamEvent[]): boolean {
  return deriveLatestRunItems(events).some((item) => item.status === "running");
}

function deriveLatestRunItems(
  events: readonly HandleMessageStreamEvent[],
): readonly RunItem[] {
  const latestTurnStart = events.findLastIndex(
    (event) => event.type === "turn.started",
  );
  const latestEvents = latestTurnStart >= 0 ? events.slice(latestTurnStart) : events;
  const items = new Map<string, RunItem>();

  collectRunItems(latestEvents, "Orchestrator", items);
  return [...items.values()];
}

function collectRunItems(
  events: readonly HandleMessageStreamEvent[],
  owner: string,
  items: Map<string, RunItem>,
) {
  for (const event of events) {
    if (event.type === "actions.requested") {
      for (const action of event.data.actions) {
        if (action.kind === "tool-call") {
          items.set(action.callId, {
            id: action.callId,
            kind: "tool",
            label: humanize(action.toolName),
            owner,
            status: "running",
          });
        } else if (action.kind === "subagent-call") {
          items.set(action.callId, {
            id: action.callId,
            kind: "subagent",
            label: humanize(action.subagentName),
            owner,
            status: "running",
          });
        } else if (action.kind === "remote-agent-call") {
          items.set(action.callId, {
            id: action.callId,
            kind: "subagent",
            label: humanize(action.remoteAgentName),
            owner,
            status: "running",
          });
        } else {
          items.set(action.callId, {
            id: action.callId,
            kind: "skill",
            label: "Load skill",
            owner,
            status: "running",
          });
        }
      }
      continue;
    }

    if (event.type === "subagent.called") {
      const existing = items.get(event.data.callId);
      items.set(event.data.callId, {
        id: event.data.callId,
        kind: "subagent",
        label: humanize(event.data.name),
        owner: existing?.owner ?? owner,
        status: existing?.status ?? "running",
      });
      continue;
    }

    if (event.type === "subagent.started") {
      const existing = items.get(event.data.callId);
      items.set(event.data.callId, {
        id: event.data.callId,
        kind: "subagent",
        label: humanize(event.data.subagentName),
        owner: existing?.owner ?? owner,
        status: existing?.status ?? "running",
      });
      continue;
    }

    if (event.type === "subagent.event") {
      collectRunItems(
        [event.data.event],
        humanize(event.data.subagentName),
        items,
      );
      continue;
    }

    if (event.type === "subagent.completed") {
      updateRunItemStatus(items, event.data.callId, "completed");
      continue;
    }

    if (event.type === "action.result") {
      updateRunItemStatus(items, event.data.result.callId, event.data.status);
    }
  }
}

function updateRunItemStatus(
  items: Map<string, RunItem>,
  callId: string,
  status: RunItemStatus,
) {
  const item = items.get(callId);
  if (item) items.set(callId, { ...item, status });
}

function humanize(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

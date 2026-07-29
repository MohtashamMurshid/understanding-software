import type { ChatStatus } from "ai";
import type { HandleMessageStreamEvent } from "eve/client";
import type { EveMessage } from "eve/react";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import type { Artifact } from "@/lib/artifact-schema";
import type { AgentInputResponse } from "./agent-message";

/**
 * Everything the studio shell and its parts need to render. State lives in
 * AgentChat; the shell and parts are presentation only.
 */
export type StudioModel = {
  readonly artifact: Artifact;
  readonly chapterLabel: string;
  readonly copied: boolean;
  readonly errorMessage: string | undefined;
  readonly events: readonly HandleMessageStreamEvent[];
  readonly isBusy: boolean;
  readonly messages: readonly EveMessage[];
  readonly onCancel: () => void;
  readonly onCopy: () => void;
  readonly onDownload: () => void;
  readonly onInputResponses: (
    responses: readonly AgentInputResponse[],
  ) => void | Promise<void>;
  readonly onPrompt: (prompt: string) => void;
  readonly onReset: () => void;
  readonly onSubmit: (message: PromptInputMessage) => void;
  readonly status: ChatStatus;
};

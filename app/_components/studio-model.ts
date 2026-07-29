import type { ChatStatus } from "ai";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import type { Artifact } from "@/lib/artifact-schema";
import type { FieldGuideMessage } from "@/lib/field-guide-message";

/**
 * Everything the studio shell and its parts need to render. State lives in
 * AgentChat; the shell and parts are presentation only.
 */
export type StudioModel = {
  /** Null until the model emits the first artifact plan. */
  readonly artifact: Artifact | null;
  readonly canExport: boolean;
  readonly chapterLabel: string;
  readonly copied: boolean;
  readonly errorMessage: string | undefined;
  readonly isBusy: boolean;
  readonly messages: readonly FieldGuideMessage[];
  readonly onCancel: () => void;
  readonly onCopy: () => void;
  readonly onDownload: () => void;
  readonly onDownloadDocx: () => void;
  readonly onPrompt: (prompt: string) => void;
  readonly onReset: () => void;
  readonly onSubmit: (message: PromptInputMessage) => void;
  readonly status: ChatStatus;
};

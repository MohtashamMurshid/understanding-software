import type { Metadata } from "next";
import { AgentChat } from "@/app/_components/agent-chat";

export const metadata: Metadata = {
  title: "Artifact Studio — Understanding Software",
  description:
    "Create an illustrated software field guide with a writer and GPT Image 2 agent.",
};

export default function ChatPage() {
  return <AgentChat />;
}

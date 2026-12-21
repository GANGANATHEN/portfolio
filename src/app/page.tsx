"use client";
import React, { useSyncExternalStore } from "react";
import CodeverseExperience from "@/components/codeverse/CodeverseExperience";
import UnifiedChatModal from "@/components/UnifiedChat/UnifiedChatModal";

const emptySubscribe = () => () => {};

export default function Home() {
  // Auto-switch to live chat tab if visited via notification email link (?live_chat=open)
  const initialTab = useSyncExternalStore<"chatbot" | "livechat">(
    emptySubscribe,
    () => {
      const params = new URLSearchParams(window.location.search);
      return params.get("live_chat") === "open" ? "livechat" : "chatbot";
    },
    () => "chatbot"
  );

  return (
    <>
      <CodeverseExperience />
      {/* Unified Floating Chat Window: AI Assistant & Direct Live Chat (preserved across 3D/2D) */}
      <UnifiedChatModal initialTab={initialTab} />
    </>
  );
}

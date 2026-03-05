"use client";

import dynamic from "next/dynamic";

const AgentChatPopup = dynamic(
  () => import("@/components/dashboard/AgentChatPopup").then((m) => ({ default: m.AgentChatPopup })),
  { ssr: false }
);

export function AgentChatPopupLazy({ role }: { role: string }) {
  return <AgentChatPopup role={role} />;
}

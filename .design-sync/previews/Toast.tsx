import { ToastProvider, useToast } from "@hako/ui";
import { useEffect } from "react";

const noop = () => {};

type Message = Parameters<ReturnType<typeof useToast>["show"]>[0];

function Show({ message }: { message: Message }) {
  const toast = useToast();
  useEffect(() => {
    toast.show(message);
  }, [toast, message]);
  return <div style={{ minHeight: 96 }} />;
}

const saved: Message = {
  tone: "success",
  message: "Saved to Inbox",
  action: { label: "Undo", onClick: noop },
  secondaryAction: { label: "Open", onClick: noop },
};
const failed: Message = {
  tone: "danger",
  message: "Couldn't fetch the page · 403 Forbidden",
  action: { label: "Retry", onClick: noop },
};
const archived: Message = { icon: "archive", message: "Archived 12 items", action: { label: "Undo", onClick: noop } };

export const Saved = () => (
  <ToastProvider>
    <Show message={saved} />
  </ToastProvider>
);

export const Failed = () => (
  <ToastProvider>
    <Show message={failed} />
  </ToastProvider>
);

export const Neutral = () => (
  <ToastProvider>
    <Show message={archived} />
  </ToastProvider>
);

import type { ToastMessage } from "./toast-message.js";

export type QueuedToast = ToastMessage & { id: number };

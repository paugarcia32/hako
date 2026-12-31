import type { Actor } from "@hako/core/auth";
import type { Logger } from "pino";
import type { LibraryServices } from "./library-services.js";

export type McpCall = { actor: Actor; services: LibraryServices; log: Logger };

import {
  SessionResponse,
  type SetupInput,
  SetupStatusResponse,
  type SignInInput,
} from "@hako/schemas";
import { z } from "zod";
import { getJson, postJson } from "./request.js";

const Ignored = z.unknown();

export function fetchSetupStatus(signal?: AbortSignal) {
  return getJson("/api/setup/status", SetupStatusResponse, signal);
}

export function fetchSession(signal?: AbortSignal) {
  return getJson("/api/auth/get-session", SessionResponse, signal);
}

export async function createAccount(input: SetupInput): Promise<void> {
  await postJson("/api/auth/sign-up/email", { ...input, name: input.email }, Ignored);
}

export async function signIn(input: SignInInput): Promise<void> {
  await postJson("/api/auth/sign-in/email", input, Ignored);
}

export async function signOut(): Promise<void> {
  await postJson("/api/auth/sign-out", {}, Ignored);
}

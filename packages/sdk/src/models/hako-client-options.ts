import type { HakoAuth } from "./hako-auth.js";

export type HakoClientOptions = {
  baseUrl: string;
  auth: HakoAuth;
  fetch?: typeof fetch;
};

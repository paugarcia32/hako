import { createHakoClient } from "@hako/sdk";

export const hako = createHakoClient({ baseUrl: window.location.origin, auth: { kind: "cookie" } });

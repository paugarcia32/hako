export type ConnectionError = {
  kind: "unreachable" | "invalidKey" | "insufficientLevel" | "notHako" | "other";
  message: string;
};

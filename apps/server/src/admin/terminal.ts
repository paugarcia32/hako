import { createInterface } from "node:readline";

// hako-admin talks to a person at a terminal; pino is for the server's logs.
export function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

export function writeError(line: string): void {
  process.stderr.write(`${line}\n`);
}

export function isInteractive(): boolean {
  return process.stdin.isTTY === true;
}

export async function readLine(): Promise<string | undefined> {
  const lines = createInterface({ input: process.stdin, terminal: false });
  for await (const line of lines) {
    lines.close();
    return line;
  }
  return undefined;
}

const enter = new Set(["\r", "\n", "\u0004"]);
const backspace = new Set(["\u007f", "\b"]);
const cancel = "\u0003";

// Resolves undefined when the user presses Ctrl+C.
export function readHidden(prompt: string): Promise<string | undefined> {
  const { stdin } = process;
  process.stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();

  return new Promise((resolve) => {
    let value = "";
    function finish(result: string | undefined) {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
      resolve(result);
    }
    function onData(chunk: string) {
      for (const char of chunk) {
        if (char === cancel) return finish(undefined);
        if (enter.has(char)) return finish(value);
        value = backspace.has(char) ? value.slice(0, -1) : value + char;
      }
    }
    stdin.on("data", onData);
  });
}

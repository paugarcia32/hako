import { readFile, writeFile } from "node:fs/promises";
import { DesignTokens } from "./models/design-tokens.js";
import { tokensToCss } from "./tokens-to-css.js";
import { tokensToTs } from "./tokens-to-ts.js";

const source = new URL("../design/tokens.json", import.meta.url);
const cssTarget = new URL("../src/styles/tokens.css", import.meta.url);
const nativeTarget = new URL("../src/native/design-tokens.ts", import.meta.url);

const tokens = DesignTokens.parse(JSON.parse(await readFile(source, "utf8")));
await writeFile(cssTarget, tokensToCss(tokens));
await writeFile(nativeTarget, tokensToTs(tokens));

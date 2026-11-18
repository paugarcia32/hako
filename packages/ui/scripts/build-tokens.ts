import { readFile, writeFile } from "node:fs/promises";
import { DesignTokens } from "./models/design-tokens.js";
import { tokensToCss } from "./tokens-to-css.js";

const source = new URL("../design/tokens.json", import.meta.url);
const target = new URL("../src/styles/tokens.css", import.meta.url);

const tokens = DesignTokens.parse(JSON.parse(await readFile(source, "utf8")));
await writeFile(target, tokensToCss(tokens));

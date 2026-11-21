import { Button, IconButton, Popover } from "@hako/ui";
import type { SyntaxRow } from "../../models/syntax-row.js";

type Props = { labelled?: boolean };

const rows: SyntaxRow[] = [
  { syntax: 'word  "exact phrase"', meaning: "Free text" },
  { syntax: "tag:rust  -tag:rust", meaning: "Has / doesn't have the tag" },
  { syntax: 'project:"side projects"', meaning: "In the project (any case)" },
  { syntax: "-project:work  no:project", meaning: "Not in the project / in none" },
  { syntax: "status:inbox  -status:archived", meaning: "Status" },
  { syntax: "type:article  type:link", meaning: "Type" },
  { syntax: "is:untagged  is:failed", meaning: "No tags / fetch failed" },
  { syntax: "is:limited", meaning: "Only the link was saved" },
  { syntax: "tag:rust,go  -tag:rust,go", meaning: "Any of the values / none of them" },
  { syntax: "source:user  source:agent", meaning: "Saved by you / by any API key" },
  { syntax: 'source:"my agent"', meaning: "Saved by that API key" },
];

export function SearchHelp({ labelled }: Props) {
  return (
    <Popover
      align={labelled ? "end" : "start"}
      trigger={
        labelled ? (
          <Button icon="filter">Filters</Button>
        ) : (
          <IconButton icon="filter" label="Search syntax" />
        )
      }
      className="w-96"
    >
      <table className="w-full text-xs">
        <tbody>
          {rows.map((row) => (
            <tr key={row.syntax}>
              <td className="whitespace-nowrap py-1 pr-3 font-mono text-mono-xs text-primary">
                {row.syntax}
              </td>
              <td className="py-1 text-tertiary">{row.meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-tertiary text-xs">
        Different filters combine with AND; commas mean OR. Press / to search from anywhere.
      </p>
    </Popover>
  );
}

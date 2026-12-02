import type { ProjectSummary } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { uploadTarget } from "./upload-target.js";

const homelab = { id: "p1", name: "Homelab" } as ProjectSummary;

describe("uploadTarget", () => {
  it("saves to the open project, or tags with the open tag", () => {
    expect(uploadTarget({ projectId: "p1" }, [homelab])).toEqual({
      label: "Homelab",
      projectId: "p1",
    });
    expect(uploadTarget({ tagName: "docker" }, [homelab])).toEqual({
      label: "docker",
      tags: ["docker"],
    });
  });

  it("saves to the Inbox anywhere else, or while projects are loading", () => {
    expect(uploadTarget({}, [homelab])).toEqual({ label: "Inbox" });
    expect(uploadTarget({ projectId: "p1" }, undefined)).toEqual({ label: "Inbox" });
  });
});

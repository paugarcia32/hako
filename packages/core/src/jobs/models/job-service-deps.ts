import type { JobCatalog } from "@hako/jobs";
import type { OperationDeps } from "../../operations/models/operation-deps.js";

export type JobServiceDeps = OperationDeps & { catalog: JobCatalog };

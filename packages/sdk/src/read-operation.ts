import { Operation, operationIdHeader, operationLabelHeader } from "@hako/schemas";

export function readOperation(headers: Headers): Operation | undefined {
  const parsed = Operation.safeParse({
    id: headers.get(operationIdHeader) ?? undefined,
    label: decodeURIComponent(headers.get(operationLabelHeader) ?? ""),
  });
  return parsed.success ? parsed.data : undefined;
}

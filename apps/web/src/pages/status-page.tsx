import type { ItemStatus } from "@hako/schemas";
import { ItemList } from "../components/item-list.js";
import { PageHeader } from "../components/page-header.js";

type Props = { title: string; status?: ItemStatus; emptyText: string };

export function StatusPage({ title, status, emptyText }: Props) {
  return (
    <section>
      <PageHeader title={title} />
      <ItemList filter={status ? { status } : {}} emptyText={emptyText} />
    </section>
  );
}

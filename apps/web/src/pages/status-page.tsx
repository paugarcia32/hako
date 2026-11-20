import type { ItemStatus } from "@hako/schemas";
import type { EmptyStateTone } from "@hako/ui";
import { ItemList } from "../components/items/item-list.js";
import { PageHeader } from "../components/layout/page-header.js";

type Props = {
  title: string;
  status?: ItemStatus;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
};

export function StatusPage({ title, status, emptyTitle, emptyDescription, emptyTone }: Props) {
  return (
    <section>
      <PageHeader title={title} />
      <ItemList
        filter={status ? { status } : {}}
        emptyTitle={emptyTitle}
        {...(emptyDescription && { emptyDescription })}
        {...(emptyTone && { emptyTone })}
      />
    </section>
  );
}

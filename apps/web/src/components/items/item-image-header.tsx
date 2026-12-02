import type { ItemImage } from "@hako/schemas";
import { IconButton, Menu, type MenuEntry } from "@hako/ui";
import { hako } from "../../lib/hako-client.js";

type Props = {
  image: ItemImage;
  edited: boolean;
  onChange(): void;
  onRemove(): void;
  onUseFetched(): void;
};

export function ItemImageHeader({ image, edited, onChange, onRemove, onUseFetched }: Props) {
  const actions: MenuEntry[] = [
    { label: "Change image…", icon: "upload", onSelect: onChange },
    { label: "Remove image", icon: "trash", onSelect: onRemove },
  ];
  if (edited) {
    actions.push({ label: "Use the fetched image", icon: "refresh", onSelect: onUseFetched });
  }
  return (
    <figure className="group/image relative m-0">
      <img
        src={hako.assetUrl(image.id, "original")}
        alt=""
        data-cover
        width={image.width}
        height={image.height}
        className="aspect-video w-full rounded-lg border bg-surface object-cover"
      />
      <div className="absolute top-2 right-2 rounded-md bg-surface opacity-0 transition-opacity duration-fast ease-out focus-within:opacity-100 group-hover/image:opacity-100 touch:opacity-100">
        <Menu
          align="end"
          trigger={<IconButton icon="more" label="Image actions" />}
          items={actions}
        />
      </div>
    </figure>
  );
}

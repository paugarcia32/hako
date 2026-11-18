import type { ComponentProps } from "react";
import { Input } from "./input.js";

type Props = Omit<ComponentProps<typeof Input>, "icon" | "type">;

export function SearchInput({ kbd = "/", placeholder = "Search", ...rest }: Props) {
  return <Input type="search" icon="search" kbd={kbd} placeholder={placeholder} {...rest} />;
}

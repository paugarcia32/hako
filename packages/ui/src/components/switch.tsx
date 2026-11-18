import { Switch as SwitchPrimitive } from "radix-ui";

type Props = {
  checked: boolean;
  onCheckedChange(checked: boolean): void;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  disabled?: boolean;
};

export function Switch({ checked, onCheckedChange, disabled, ...labelling }: Props) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className="relative h-4.5 w-8 shrink-0 cursor-pointer rounded-full bg-(--border-control) transition-colors duration-base ease-out disabled:cursor-not-allowed disabled:opacity-45 data-[state=checked]:bg-accent"
      {...labelling}
    >
      <SwitchPrimitive.Thumb className="block size-3.5 translate-x-0.5 rounded-full bg-knob transition-transform duration-base ease-out data-[state=checked]:translate-x-4" />
    </SwitchPrimitive.Root>
  );
}

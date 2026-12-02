import { Button, Icon, Swap } from "@hako/ui";

const label = (swapped: boolean) => (
  <Swap
    swapped={swapped}
    from={
      <>
        <Icon name="copy" size="nav" />
        Copy
      </>
    }
    to={
      <>
        <Icon name="check" size="nav" className="drawn-check text-success" />
        Copied
      </>
    }
  />
);

export const CopyButton = () => <Button size="sm">{label(false)}</Button>;

export const CopiedButton = () => <Button size="sm">{label(true)}</Button>;

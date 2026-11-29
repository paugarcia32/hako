export type CreateInviteDialogProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onCreated(): void;
};

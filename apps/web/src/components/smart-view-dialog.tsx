import { type SmartViewColor, smartViewColors, smartViewIcons } from "@hako/schemas";
import { Button, cx, Dialog, Icon, Input, useToast } from "@hako/ui";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { colorToken } from "../lib/smart-view-color.js";
import type { SmartViewDialogState } from "../models/smart-view-dialog-state.js";
import type { SmartViewFormValues } from "../models/smart-view-form-values.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { FilterBuilder } from "./filter-builder.js";

type Props = {
  state: SmartViewDialogState | undefined;
  onClose(): void;
};

const blank: SmartViewFormValues = { name: "", icon: "filter", color: "neutral", query: "" };

function initialValues(state: SmartViewDialogState | undefined): SmartViewFormValues {
  if (!state) return blank;
  if (state.mode === "create") return { ...blank, query: state.query };
  const { name, icon, color, query } = state.view;
  return { name: state.mode === "duplicate" ? `${name} copy` : name, icon, color, query };
}

function colorLabel(color: SmartViewColor): string {
  return `${color.slice(0, 1).toUpperCase()}${color.slice(1)}`;
}

export function SmartViewDialog({ state, onClose }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState(blank);
  const [error, setError] = useState<string>();
  const create = useLibraryMutation(hako.smartViews.create);
  const update = useLibraryMutation((input: SmartViewFormValues & { id: string }) => {
    const { id, ...changes } = input;
    return hako.smartViews.update(id, changes);
  });
  const busy = create.isPending || update.isPending;
  const editing = state?.mode === "edit" ? state.view : undefined;

  useEffect(() => {
    setValues(initialValues(state));
    setError(undefined);
  }, [state]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, ...values });
        toast.show({ message: `Saved smart view "${values.name.trim()}"`, tone: "success" });
        onClose();
        return;
      }
      const source = state?.mode === "duplicate" ? state.view : undefined;
      const view = await create.mutateAsync({
        ...values,
        ...(source && { layout: source.layout, sort: source.sort, groupBy: source.groupBy }),
      });
      toast.show({ message: `Created smart view "${view.name}"`, tone: "success" });
      onClose();
      await navigate({ to: "/views/$viewId", params: { viewId: view.id } });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog
      open={state !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={editing ? "Edit smart view" : "New smart view"}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Name"
          required
          autoFocus
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
        />
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-secondary text-xs-medium">Icon</legend>
          <div className="flex flex-wrap gap-1">
            {smartViewIcons.map((icon) => (
              <button
                key={icon}
                type="button"
                aria-label={icon}
                aria-pressed={values.icon === icon}
                onClick={() => setValues({ ...values, icon })}
                className="grid size-7 cursor-pointer place-items-center rounded-md text-secondary transition-colors duration-fast ease-out hover:bg-hover hover:text-primary aria-pressed:bg-hover aria-pressed:text-primary border border-transparent aria-pressed:border-strong"
              >
                <Icon name={icon} size="button" />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-secondary text-xs-medium">Color</legend>
          <div className="flex flex-wrap gap-1">
            {smartViewColors.map((color) => {
              const token = colorToken(color);
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={colorLabel(color)}
                  title={colorLabel(color)}
                  aria-pressed={values.color === color}
                  onClick={() => setValues({ ...values, color })}
                  className="grid size-7 cursor-pointer place-items-center rounded-md transition-colors duration-fast ease-out hover:bg-hover aria-pressed:bg-hover border border-transparent aria-pressed:border-strong"
                >
                  <span
                    aria-hidden
                    className={cx("size-3 rounded-full", !token && "border border-strong")}
                    style={token ? { backgroundColor: `var(--${token})` } : undefined}
                  />
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <span className="text-secondary text-xs-medium">Filters</span>
          <FilterBuilder
            query={values.query}
            onChange={(query) => setValues((current) => ({ ...current, query }))}
            {...(editing && { brokenRefs: editing.brokenRefs })}
          />
        </div>
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            {editing ? "Save" : "Create smart view"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

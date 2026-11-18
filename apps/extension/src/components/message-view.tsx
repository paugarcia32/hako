import { browser } from "wxt/browser";
import { mutedTextClass, secondaryButtonClass } from "./styles.js";

type Props = { title: string; detail?: string | undefined; showOptions?: boolean };

export function MessageView({ title, detail, showOptions = false }: Props) {
  return (
    <div className="space-y-2">
      <p className="font-medium">{title}</p>
      {detail && <p className={mutedTextClass}>{detail}</p>}
      {showOptions && (
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => void browser.runtime.openOptionsPage()}
        >
          Open extension settings
        </button>
      )}
    </div>
  );
}

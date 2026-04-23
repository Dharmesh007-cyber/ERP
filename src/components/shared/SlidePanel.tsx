import type { ReactNode } from "react";

interface SlidePanelProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  /** Overrides default `max-w-xl` on the sheet (e.g. `max-w-2xl`). */
  sheetClassName?: string;
  /** Full-screen is recommended for data entry flows. */
  mode?: "fullscreen" | "sheet";
  children: ReactNode;
}

export function SlidePanel({
  open,
  title,
  description,
  onClose,
  sheetClassName,
  mode = "fullscreen",
  children,
}: SlidePanelProps) {
  if (!open) {
    return null;
  }

  const isFullscreen = mode === "fullscreen";

  return (
    <div
      className={`fixed inset-y-0 right-0 z-[2000] ${isFullscreen ? "bg-transparent" : "left-0 flex justify-end bg-slate-900/25"}`}
      style={isFullscreen ? { left: "var(--app-sidebar-width, 0px)" } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`h-full w-full bg-white ${
          isFullscreen ? "" : `border-l border-slate-200 shadow-2xl ${sheetClassName ?? "max-w-xl"}`
        } ${isFullscreen ? (sheetClassName ?? "") : ""}`}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-slate-900">{title}</h2>
                {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
              </div>
              <button
                type="button"
                className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={onClose}
              >
                {isFullscreen ? "Back" : "Close"}
              </button>
            </div>
          </div>
          <div className={`min-h-0 flex-1 overflow-auto px-5 py-5 ${isFullscreen ? "bg-slate-50/60" : ""}`}>
            <div className={isFullscreen ? "mx-auto w-full max-w-5xl" : undefined}>{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string; email?: string };

export interface MultiSelectProps {
  value: string[]; // selected ids
  onChange: (v: string[]) => void;
  options: Option[];
  placeholder?: string;
  triggerClassName?: string;
  panelClassName?: string;
  ariaLabel?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select...",
  triggerClassName,
  panelClassName,
  ariaLabel = "Multi select",
}) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const bufferRef = React.useRef("");

  const filtered = React.useMemo(() => {
    const q = bufferRef.current.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      return (
        o.name.toLowerCase().includes(q) ||
        (o.email && o.email.toLowerCase().includes(q))
      );
    });
  }, [options, query]);

  const toggleLocal = (id: string) => {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  };

  // capture typing while popover is open. We attach a window listener but *only* when
  // the popover is open, and we ignore typing when some real input/textarea/contentEditable is focused.
  React.useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      // ignore modifier combos
      if (e.ctrlKey || e.metaKey) return;

      const active = document.activeElement as HTMLElement | null;
      const isEditing =
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.isContentEditable);
      if (isEditing) return; // don't steal typing when user is using another field

      // printable characters (length === 1) — includes space and punctuation
      if (e.key.length === 1) {
        // append character
        bufferRef.current = bufferRef.current + e.key;
        setQuery(bufferRef.current);
        e.preventDefault();
        return;
      }

      if (e.key === "Backspace") {
        bufferRef.current = bufferRef.current.slice(0, -1);
        setQuery(bufferRef.current);
        e.preventDefault();
        return;
      }

      if (e.key === "Escape") {
        bufferRef.current = "";
        setQuery("");
        e.preventDefault();
        return;
      }

      // ignore arrow keys, Enter, Tab, etc. (user asked not to implement arrow navigation)
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  React.useEffect(() => {
    if (!open) {
      bufferRef.current = "";
      setQuery("");
    }
  }, [open]);

  const displayedText = placeholder;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            open ? "ring-2 ring-ring ring-offset-2" : "",
            triggerClassName
          )}
        >
          <span className="line-clamp-1 text-left text-muted-foreground">
            {displayedText}
          </span>

          <svg
            className="ml-2 h-4 w-4 opacity-50"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="start"
          className={cn(
            "relative z-50 min-w-[12rem] rounded-md border bg-popover text-popover-foreground shadow-md p-0",
            panelClassName
          )}
        >
          {/* inner scroll container */}
          <div className="max-h-80 overflow-y-auto p-1">
            <div role="listbox" aria-multiselectable="true">
              {filtered.length === 0 ? (
                <div className="p-2 text-sm text-muted-foreground">
                  No options
                </div>
              ) : (
                filtered.map((opt) => {
                  const active = value.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => toggleLocal(opt.id)}
                      className={cn(
                        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-3 text-sm outline-none text-left",
                        active ? "bg-accent/10" : "hover:bg-muted/5",
                        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                      )}
                    >
                      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                        {active ? <Check className="h-4 w-4" /> : null}
                      </span>

                      <div className="flex-1">
                        <div className="text-sm font-medium leading-tight">
                          {opt.name}
                        </div>
                        {opt.email && (
                          <div className="text-xs text-muted-foreground">
                            {opt.email}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t px-2 py-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {query ? (
                <>
                  <span>Filter:</span>
                  <span className="font-medium">{query}</span>
                </>
              ) : (
                <span className="text-muted-foreground">Type to filter</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {query ? (
                <button
                  className="rounded px-2 py-1 text-xs hover:bg-muted"
                  type="button"
                  onClick={() => {
                    bufferRef.current = "";
                    setQuery("");
                  }}
                >
                  Clear
                </button>
              ) : null}

              <Popover.Close asChild>
                <button
                  aria-label="Close"
                  className="rounded px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                  type="button"
                >
                  <X className="h-4 w-4" />
                </button>
              </Popover.Close>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default MultiSelect;

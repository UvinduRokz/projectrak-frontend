import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check } from "lucide-react";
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
  const toggleLocal = (id: string) => {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  };

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            triggerClassName
          )}
        >
          {/* Always show placeholder */}
          <span className="line-clamp-1 text-left text-muted-foreground">
            {placeholder}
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
              {options.length === 0 ? (
                <div className="p-2 text-sm text-muted-foreground">
                  No options
                </div>
              ) : (
                options.map((opt) => {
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

          <Popover.Close asChild>
            <button
              aria-label="Close"
              className="absolute top-2 right-2 text-xs text-muted-foreground hover:text-foreground"
              type="button"
            >
              ✕
            </button>
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default MultiSelect;

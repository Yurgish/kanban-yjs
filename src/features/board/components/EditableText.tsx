import { cn, Input, Textarea } from "@ui";
import { type KeyboardEvent, useState } from "react";

interface EditableTextProps {
  value: string;
  onCommit: (next: string) => void;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  /** Titles must not become empty; an empty edit is discarded. */
  allowEmpty?: boolean;
  onEditingChange?: (editing: boolean) => void;
  className?: string;
}

/**
 * Click to edit. While the field is focused the text lives in local state and
 * is written to the store on Enter or blur: writing on every keystroke would
 * let remote changes rewrite the field under the cursor. Live co-editing of
 * one text (bound to Y.Text) comes with the card editor in stage 3.
 */
export function EditableText({
  value,
  onCommit,
  label,
  placeholder,
  multiline = false,
  allowEmpty = false,
  onEditingChange,
  className,
}: EditableTextProps) {
  const [editing, setEditing] = useState<string | null>(null);

  const setMode = (next: string | null) => {
    setEditing(next);
    onEditingChange?.(next !== null);
  };

  const commit = () => {
    if (editing === null) return;
    const next = multiline ? editing : editing.trim();
    if (next !== value && (allowEmpty || next !== "")) onCommit(next);
    setMode(null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Keep keys away from the draggable parent (Space would start a drag).
    event.stopPropagation();
    if (event.key === "Escape") setMode(null);
    if (event.key === "Enter" && (!multiline || event.ctrlKey)) commit();
  };

  if (editing === null) {
    return (
      <button
        type="button"
        aria-label={`Edit ${label}`}
        onClick={() => setMode(value)}
        onKeyDown={(event) => event.stopPropagation()}
        className={cn(
          "w-full cursor-text rounded-sm px-1 text-left whitespace-pre-wrap hover:bg-accent",
          !value && "text-muted-foreground",
          className,
        )}
      >
        {value || placeholder}
      </button>
    );
  }

  const fieldProps = {
    "aria-label": label,
    autoFocus: true,
    value: editing,
    placeholder,
    onBlur: commit,
    onKeyDown,
  };
  return multiline ? (
    <Textarea
      {...fieldProps}
      onChange={(event) => setEditing(event.target.value)}
      className="min-h-16 text-sm"
    />
  ) : (
    <Input
      {...fieldProps}
      onChange={(event) => setEditing(event.target.value)}
      className="h-8"
    />
  );
}

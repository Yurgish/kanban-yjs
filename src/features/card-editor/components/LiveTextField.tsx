import { mapSelection, type Selection } from "@shared";
import { cn, Input, Textarea } from "@ui";
import { type ChangeEvent, type Ref, useLayoutEffect, useRef } from "react";

interface LiveTextFieldProps {
  value: string;
  /** Called on every keystroke; the store writes only the changed range. */
  onChange: (next: string) => void;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/**
 * A text field bound live to a card field: every keystroke is written to the
 * document, and peers' changes appear while the user types.
 *
 * When a peer's change arrives, React replaces the field's value and the
 * browser would put the caret at the end. The selection is remembered on
 * every change and mapped through the peer's edit (`mapSelection`), so the
 * caret stays next to the same characters. Works for both text variants.
 */
export function LiveTextField({
  value,
  onChange,
  label,
  placeholder,
  multiline = false,
  className,
}: LiveTextFieldProps) {
  const ref = useRef<Field>(null);
  // The value currently on screen, and the last one this field wrote itself.
  const shown = useRef(value);
  const written = useRef<string | null>(null);
  const selection = useRef<Selection>({
    start: value.length,
    end: value.length,
  });

  const remember = () => {
    const field = ref.current;
    if (!field) return;
    selection.current = {
      start: field.selectionStart ?? 0,
      end: field.selectionEnd ?? 0,
    };
  };

  useLayoutEffect(() => {
    const prev = shown.current;
    shown.current = value;
    if (value === prev || value === written.current) return;
    // A peer changed the text under the caret.
    const field = ref.current;
    const next = mapSelection(prev, value, selection.current);
    selection.current = next;
    if (field && document.activeElement === field) {
      field.setSelectionRange(next.start, next.end);
    }
  }, [value]);

  const handleChange = (event: ChangeEvent<Field>) => {
    written.current = event.target.value;
    remember();
    onChange(event.target.value);
  };

  const props = {
    "aria-label": label,
    placeholder,
    value,
    onChange: handleChange,
    onSelect: remember,
  };
  return multiline ? (
    <Textarea
      {...props}
      ref={ref as Ref<HTMLTextAreaElement>}
      className={cn("min-h-40", className)}
    />
  ) : (
    <Input
      {...props}
      ref={ref as Ref<HTMLInputElement>}
      className={className}
    />
  );
}

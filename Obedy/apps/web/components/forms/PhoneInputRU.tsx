"use client";

import * as React from "react";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";

const PREFIX = "+7 ";
const DIGITS_ONLY = /^\d*$/;

/** Normalize to E.164-like +79991234567 (11 digits after +7). */
export function normalizePhoneRU(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("8") && digits.length >= 11) digits = digits.slice(1);
  if (digits.startsWith("7")) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  return "+7" + digits;
}

/** Format for display: +7 (999) 123-45-67 */
export function formatPhoneDisplay(normalized: string): string {
  const digits = normalized.replace(/\D/g, "").slice(1, 11); // drop +7, take up to 10
  if (digits.length <= 3) return PREFIX + digits;
  if (digits.length <= 6) return `${PREFIX}(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `${PREFIX}(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 8)}-${digits.slice(8, 10)}`;
}

type PhoneInputRUProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (normalized: string, displayValue: string) => void;
  /** When true, input is read-only (e.g. profile phone from auth). */
  readOnly?: boolean;
};

export function PhoneInputRU({ value, onChange, readOnly, className, ...props }: PhoneInputRUProps) {
  const [display, setDisplay] = React.useState(() => formatPhoneDisplay(normalizePhoneRU(value)));

  React.useEffect(() => {
    const norm = normalizePhoneRU(value);
    setDisplay(formatPhoneDisplay(norm));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, "");
    let rest = digits;
    if (rest.startsWith("8")) rest = rest.slice(1);
    if (rest.startsWith("7")) rest = rest.slice(1);
    rest = rest.slice(0, 10);
    const normalized = "+7" + rest;
    const nextDisplay = formatPhoneDisplay(normalized);
    setDisplay(nextDisplay);
    onChange(normalized, nextDisplay);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && display.length <= PREFIX.length) {
      onChange("+7", PREFIX);
      setDisplay(PREFIX);
    }
  };

  return (
    <Input
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      value={display}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      readOnly={readOnly}
      placeholder="+7 (999) 000-00-00"
      className={cn(readOnly && "bg-muted/50", className)}
      {...props}
    />
  );
}

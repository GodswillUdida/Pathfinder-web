// src/components/auth/PasswordField.tsx
"use client";

import { useState, type ChangeEvent, type KeyboardEvent, type Ref } from "react";
import { AlertCircle, Eye, EyeOff, TriangleAlert } from "lucide-react";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { cn } from "@/lib/utils";

interface PasswordFieldProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  autoComplete?: "current-password" | "new-password";
  inputRef?: Ref<HTMLInputElement>;
  /** Rendered on the label row, right-aligned (e.g. "Forgot password?"). */
  labelAside?: React.ReactNode;
}

export function PasswordField({
  id = "password",
  label = "Password",
  value,
  onChange,
  onBlur,
  error,
  autoComplete = "current-password",
  inputRef,
  labelAside,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);

  // getModifierState reports the real Caps Lock state on key events
  const sniffCaps = (e: KeyboardEvent<HTMLInputElement>) =>
    setCaps(e.getModifierState("CapsLock"));

  const describedBy = [error ? `${id}-error` : null, caps ? `${id}-caps` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-[13px] font-semibold text-foreground">
          {label}
        </Label>
        {labelAside}
      </div>

      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          onBlur={() => {
            setCaps(false);
            onBlur?.();
          }}
          onKeyDown={sniffCaps}
          onKeyUp={sniffCaps}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
          className={cn(
            "h-12 w-full rounded-xl border-border bg-background pr-12 pl-3.5 text-base shadow-none transition-colors hover:border-brand-300 md:text-sm",
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>

      {caps && (
        <p
          id={`${id}-caps`}
          role="status"
          className="mt-1.5 flex items-center gap-1.5 text-[13px] text-warning-foreground dark:text-warning"
        >
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
          Caps Lock is on
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
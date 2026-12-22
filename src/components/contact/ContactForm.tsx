// src/components/contact/ContactForm.tsx
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Lightbulb,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
  type LucideIcon,
} from "lucide-react";
// npx shadcn@latest add input textarea label button
import { Button, buttonVariants } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { Textarea } from "@/components/ui cpoy 1/textarea";
import { Spotlight } from "@/components/ui cpoy 1/spotlight";
import { ApiError } from "@/lib/api/errors";
import { notify } from "@/lib/notify";
import { useCalm } from "@/hooks/use-calm";
import {
  EMPTY_VALUES,
  FIELD_ORDER,
  INTENTS,
  MESSAGE_MAX,
  MESSAGE_MIN,
  PROGRAMMES,
  REPLY_WINDOW,
  normalizePhone,
  validate,
  type ContactValues,
  type Errors,
  type FieldKey,
  type IntentId,
  type PreferredContact,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const DRAFT_KEY = "pf:contact-draft";
const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

const PREFERRED: { id: PreferredContact; label: string; icon: LucideIcon }[] = [
  { id: "email", label: "Email", icon: Mail },
  { id: "phone", label: "Phone call", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
];

const control =
  "h-11 w-full rounded-xl border-border bg-background px-3.5 text-base shadow-none transition-colors hover:border-brand-300 md:text-sm";

interface ContactPayload {
  intent: IntentId;
  name: string;
  email: string;
  phone?: string;
  organisation?: string;
  programme?: string;
  subject: string;
  message: string;
  preferredContact: PreferredContact;
  source: "contact-page";
}

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-destructive">
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label htmlFor={id} className="text-[13px] font-semibold text-foreground">
          {label}
          {required ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : (
            <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
          )}
        </Label>
        {hint ? <span className="text-xs text-muted-foreground tabular-nums">{hint}</span> : null}
      </div>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Success                                                                   */
/* -------------------------------------------------------------------------- */

function Sent({
  summary,
  onReset,
}: {
  summary: { intent: IntentId; preferred: PreferredContact; email: string };
  onReset: () => void;
}) {
  const channel =
    summary.preferred === "email"
      ? `an email to ${summary.email}`
      : summary.preferred === "phone"
        ? "a phone call"
        : "WhatsApp";

  const steps = [
    { t: "Received", d: "Your message is in our inbox." },
    { t: "Routed", d: "We send it to the right person on the team." },
    { t: "Reply", d: `Expect ${channel} within ${REPLY_WINDOW}.` },
  ];

  return (
    <div className="py-2">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-success/15 text-success">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle className="pf-draw" cx="12" cy="12" r="9.5" pathLength={1} />
            <path className="pf-draw pf-draw--late" d="M7.5 12.5l3 3 6-6.5" pathLength={1} />
          </svg>
        </span>
        <div>
          <h3 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Message received
          </h3>
          <p className="text-sm text-muted-foreground">
            Thank you. You don&rsquo;t need to send it again.
          </p>
        </div>
      </div>

      <ol className="mt-8 space-y-0">
        {steps.map((s, i) => (
          <li key={s.t} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 && (
              <span aria-hidden className="absolute top-9 bottom-0 left-3.75 w-px bg-border" />
            )}
            <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-border bg-card font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
              {i + 1}
            </span>
            <div className="pt-0.5">
              <p className="font-display text-[15px] font-semibold text-foreground">{s.t}</p>
              <p className="text-sm text-muted-foreground">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="button" variant="outline" onClick={onReset} className="rounded-full">
          <RotateCcw className="size-4" aria-hidden />
          Send another message
        </Button>
        <Link href="/programs" className={cn(buttonVariants({ variant: "ghost" }), "rounded-full")}>
          Browse programmes
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Form                                                                      */
/* -------------------------------------------------------------------------- */

export function ContactForm() {
  const calm = useCalm();

  const [values, setValues] = useState<ContactValues>(EMPTY_VALUES);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactValues, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [sent, setSent] = useState<{
    intent: IntentId;
    preferred: PreferredContact;
    email: string;
  } | null>(null);

  const intent = INTENTS.find((i) => i.id === values.intent) ?? INTENTS[0];

  /* Restore a saved draft (sessionStorage) and honour ?intent=courses */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      const draft = raw ? (JSON.parse(raw) as Partial<ContactValues>) : {};
      const q = new URLSearchParams(window.location.search).get("intent");
      const fromUrl = INTENTS.find((i) => i.id === q)?.id;
      // Restore persisted browser state after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValues((v) => ({ ...v, ...draft, website: "", ...(fromUrl ? { intent: fromUrl } : {}) }));
    } catch {
      /* storage blocked: start fresh */
    }
  }, []);

  /* Debounced draft save: a refresh or accidental navigation never costs the message */
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (values.name || values.email || values.subject || values.message) {
          sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...values, website: "" }));
        }
      } catch {
        /* ignore */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [values]);

  const errors = useMemo<Errors>(() => ({ ...validate(values), ...serverErrors }), [values, serverErrors]);
  const show = (k: keyof ContactValues) => (attempted || touched[k] ? errors[k] : undefined);

  const set = <K extends keyof ContactValues>(k: K, v: ContactValues[K]) => {
    setValues((prev) => ({ ...prev, [k]: v }));
    setServerErrors((prev) => {
      if (!prev[k]) return prev;
      const next = { ...prev };
      delete next[k];
      return next;
    });
  };

  /** Props shared by every text control */
  const bind = (k: FieldKey) => ({
    id: k,
    name: k,
    value: values[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value),
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    "aria-invalid": !!show(k),
    "aria-describedby": show(k) ? `${k}-error` : undefined,
  });

  /* ------------------------------ submission ------------------------------ */

  const send = useMutation({
    mutationFn: async (payload: ContactPayload) => {
      let res: Response;
      try {
        res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        throw new ApiError("Network error", 0);
      }
      if (!res.ok) {
        const body: unknown = await res.json().catch(() => null);
        const message =
          typeof body === "object" && body !== null && "message" in body &&
          typeof (body as { message: unknown }).message === "string"
            ? (body as { message: string }).message
            : "Failed to send message";
        throw new ApiError(message, res.status, body);
      }
    },
  });

  const finish = () => {
    setSent({ intent: values.intent, preferred: values.preferred, email: values.email.trim() });
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    notify.success("Message sent", {
      description: `We'll reply within ${REPLY_WINDOW}.`,
      id: "contact-sent",
    });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    setAttempted(true);

    const errs = validate(values);
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (first) {
      document.getElementById(first)?.focus();
      notify.warning("Please check the highlighted fields", { id: "contact-invalid", duration: 3500 });
      return;
    }

    // Honeypot: bots fill hidden fields. Pretend success, send nothing.
    if (values.website) {
      finish();
      return;
    }

    const phone = values.phone.trim();
    send.mutate(
      {
        intent: values.intent,
        name: values.name.trim(),
        email: values.email.trim(),
        phone: phone ? normalizePhone(phone) : undefined,
        organisation: values.intent === "partnership" ? values.organisation.trim() : undefined,
        programme: values.intent === "courses" && values.programme ? values.programme : undefined,
        subject: values.subject.trim(),
        message: values.message.trim(),
        preferredContact: values.preferred,
        source: "contact-page",
      },
      {
        onSuccess: finish,
        onError: (err) => {
          if (err instanceof ApiError && err.fieldErrors) {
            const mapped: Errors = {};
            for (const [field, msgs] of Object.entries(err.fieldErrors)) {
              if (field in values && msgs[0]) mapped[field as keyof ContactValues] = msgs[0];
            }
            setServerErrors(mapped);
          }
          notify.fromError(err, { title: "Couldn't send your message", retry: () => submit() });
        },
      },
    );
  };

  const reset = () => {
    setValues(EMPTY_VALUES);
    setTouched({});
    setAttempted(false);
    setServerErrors({});
    setSent(null);
  };

  const msgLen = values.message.trim().length;
  const fade = calm
    ? { initial: false as const }
    : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.25 } };
  const SpotlightWithChildren = Spotlight as ComponentType<
    ComponentProps<typeof Spotlight> & {
      children?: ReactNode;
      id?: string;
      as?: string;
      "aria-labelledby"?: string;
    }
  >;

  /* -------------------------------- render -------------------------------- */

  return (
    <SpotlightWithChildren id="contact-form" as="section" aria-labelledby="contact-form-heading">
      <h2
        id="contact-form-heading"
        className="pf-display text-[clamp(1.6rem,3.2vw,2.25rem)] leading-tight font-bold tracking-tight text-foreground"
      >
        Send us a message
      </h2>
      <p className="mt-2 max-w-prose text-[0.95rem] text-muted-foreground">
        Tell us what you need and we&rsquo;ll point it at the right person.
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {sent ? (
          <motion.div key="sent" {...fade} className="mt-8" aria-live="polite">
            <Sent summary={sent} onReset={reset} />
          </motion.div>
        ) : (
          <motion.form key="form" {...fade} onSubmit={submit} noValidate className="mt-8 space-y-9">
            {/* 01 · Intent */}
            <fieldset>
              <legend className="pf-eyebrow mb-3">
                <i>01</i> What can we help with?
              </legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {INTENTS.map((i) => {
                  const Icon = i.icon;
                  return (
                    <label key={i.id} className="cursor-pointer">
                      <input
                        type="radio"
                        name="intent"
                        value={i.id}
                        checked={values.intent === i.id}
                        onChange={() => set("intent", i.id)}
                        className="peer sr-only"
                      />
                      <span
                        className={cn(
                          "flex h-full flex-col items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5 text-left",
                          "transition-[transform,border-color,background-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-brand-300 active:scale-[0.97]",
                          SPRING_EASE,
                          "peer-checked:border-primary peer-checked:bg-accent peer-checked:shadow-[0_0_0_3px_color-mix(in_oklch,var(--brand-500)_18%,transparent)]",
                          "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-lg bg-secondary text-muted-foreground transition-colors",
                            values.intent === i.id && "bg-primary text-primary-foreground",
                          )}
                        >
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="font-display text-[13.5px] font-semibold tracking-tight text-foreground">
                          {i.label}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Guidance + one-tap subject suggestions (change with the intent) */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={intent.id}
                  {...fade}
                  className="mt-3 flex gap-3 rounded-2xl border border-border bg-secondary/50 p-4"
                >
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-amber" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-sm leading-relaxed text-muted-foreground">{intent.guidance}</p>
                    {intent.subjects.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Suggested subjects">
                        {intent.subjects.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              set("subject", s);
                              document.getElementById("message")?.focus();
                            }}
                            className={cn(
                              "rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground",
                              "transition-colors hover:border-primary/50 hover:bg-accent",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </fieldset>

            {/* 02 · Details */}
            <fieldset className="space-y-5">
              <legend className="pf-eyebrow mb-1">
                <i>02</i> About you
              </legend>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="name" label="Full name" required error={show("name")}>
                  <Input {...bind("name")} autoComplete="name" placeholder="Ada Okafor" className={control} />
                </Field>
                <Field id="email" label="Email address" required error={show("email")}>
                  <Input
                    {...bind("email")}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="ada@example.com"
                    className={control}
                  />
                </Field>
              </div>

              {/* Preferred channel (native radios: arrow keys + screen readers for free) */}
              <div>
                <p className="mb-1.5 text-[13px] font-semibold text-foreground">How should we reply?</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/60 p-1" role="radiogroup" aria-label="Preferred contact method">
                  {PREFERRED.map(({ id, label, icon: Icon }) => (
                    <label key={id} className="cursor-pointer">
                      <input
                        type="radio"
                        name="preferred"
                        value={id}
                        checked={values.preferred === id}
                        onChange={() => set("preferred", id)}
                        className="peer sr-only"
                      />
                      <span
                        className={cn(
                          "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold text-muted-foreground",
                          "transition-[transform,background-color,color,box-shadow] duration-300 active:scale-95",
                          SPRING_EASE,
                          "peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm",
                          "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden />
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  id="phone"
                  label="Phone number"
                  required={values.preferred !== "email"}
                  error={show("phone")}
                >
                  <Input
                    {...bind("phone")}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0701 458 0375"
                    className={control}
                  />
                </Field>

                {/* Conditional fields */}
                {values.intent === "courses" && (
                  <div>
                    <div className="mb-1.5">
                      <Label htmlFor="programme" className="text-[13px] font-semibold text-foreground">
                        Programme of interest
                        <span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
                      </Label>
                    </div>
                    <select
                      id="programme"
                      name="programme"
                      value={values.programme}
                      onChange={(e) => set("programme", e.target.value)}
                      className={cn(control, "border")}
                    >
                      <option value="">Select a programme</option>
                      {PROGRAMMES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {values.intent === "partnership" && (
                  <Field id="organisation" label="Organisation" required error={show("organisation")}>
                    <Input
                      {...bind("organisation")}
                      autoComplete="organization"
                      placeholder="University or company name"
                      className={control}
                    />
                  </Field>
                )}
              </div>
            </fieldset>

            {/* 03 · Message */}
            <fieldset className="space-y-5">
              <legend className="pf-eyebrow mb-1">
                <i>03</i> Your message
              </legend>

              <Field id="subject" label="Subject" required error={show("subject")}>
                <Input {...bind("subject")} placeholder="How can we help?" className={control} />
              </Field>

              <Field
                id="message"
                label="Message"
                required
                error={show("message")}
                hint={
                  msgLen < MESSAGE_MIN ? `${msgLen}/${MESSAGE_MIN} min` : `${msgLen}/${MESSAGE_MAX}`
                }
              >
                <Textarea
                  {...bind("message")}
                  rows={6}
                  maxLength={MESSAGE_MAX + 200}
                  placeholder={intent.placeholder}
                  className="min-h-36 w-full resize-y rounded-xl border-border bg-background px-3.5 py-3 text-base shadow-none transition-colors hover:border-brand-300 md:text-sm"
                />
              </Field>
            </fieldset>

            {/* Honeypot (off-screen, skipped by keyboard and screen readers) */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values.website}
                  onChange={(e) => set("website", e.target.value)}
                />
              </label>
            </div>

            <div>
              <Button
                type="submit"
                size="lg"
                disabled={send.isPending}
                className={cn(
                  "group h-12 w-full justify-between rounded-full pr-1.5 pl-6 text-sm font-semibold sm:w-auto sm:min-w-64",
                  "transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 active:scale-[0.97]",
                  SPRING_EASE,
                )}
              >
                {send.isPending ? (
                  <>
                    Sending…
                    <span className="grid size-9 place-items-center">
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    </span>
                  </>
                ) : (
                  <>
                    Send message
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-full bg-brand-amber text-brand-950 transition-transform duration-500 group-hover:rotate-45",
                        SPRING_EASE,
                      )}
                    >
                      <Send className="size-4" aria-hidden />
                    </span>
                  </>
                )}
              </Button>

              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                By sending this you agree to our{" "}
                <Link href="/legal/privacy" className="font-semibold text-foreground underline underline-offset-2">
                  Privacy Policy
                </Link>
                . We only use your details to reply to you.
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </SpotlightWithChildren>
  );
}
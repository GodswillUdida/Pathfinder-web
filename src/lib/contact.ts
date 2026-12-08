// src/lib/contact.ts
// Pure data + helpers for the Contact page. Safe to import anywhere.

import {
  GraduationCap,
  Handshake,
  LifeBuoy,
  MessageCircle,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Channels                                                                  */
/* -------------------------------------------------------------------------- */

export const CONTACT = {
  email: "pathfinderofficialteam@gmail.com",
  phoneDisplay: "+234 701 458 0375",
  phoneTel: "+2347014580375",
  // ASSUMPTION: the support number is also on WhatsApp. Change if not.
  whatsapp: "2347014580375",
  address: "45 Abeokuta St, Ogba, Lagos",
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3963.081663153641!2d3.3390853!3d6.6367804!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x103b93e20104510f%3A0xa5136626d87ff4b8!2s45%20Abeokuta%20St%2C%20Ogba%2C%20Lagos%20100283%2C%20Lagos!5e0!3m2!1sen!2sng!4v1769608826941!5m2!1sen!2sng",
} as const;

export const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}`;
export const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CONTACT.address)}`;

export const waLink = (text: string) =>
  `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;

export const SOCIALS = [
  { name: "Facebook", href: "https://www.facebook.com/pathfinderofficial" },
  { name: "X (Twitter)", href: "https://twitter.com/pathfinderoff" },
  { name: "Instagram", href: "https://www.instagram.com/pathfinderofficial/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/pathfinderofficial" },
] as const;

export const REPLY_WINDOW = "24–48 hours on business days";

/* -------------------------------------------------------------------------- */
/*  Office hours (Africa/Lagos). ONE source: the UI derives all copy from it. */
/*  NOTE: your old page said "Mon–Sat 8am–7pm" on the Call card but           */
/*  "Mon–Fri 9am–6pm, Sat & Sun 8am–7pm" in Office Hours. This uses the       */
/*  latter. Confirm, then edit here only.                                     */
/* -------------------------------------------------------------------------- */

export const TZ = "Africa/Lagos";

export interface HoursGroup {
  id: string;
  label: string;
  days: number[]; // 0 = Sunday
  open: number; // hour, 24h
  close: number;
}

export const HOURS: HoursGroup[] = [
  { id: "weekday", label: "Monday – Friday", days: [1, 2, 3, 4, 5], open: 9, close: 18 },
  { id: "weekend", label: "Saturday & Sunday", days: [0, 6], open: 8, close: 19 },
];

const DAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const DAY_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const groupFor = (day: number) => HOURS.find((g) => g.days.includes(day)) ?? HOURS[0];

export const fmtHour = (h: number) =>
  `${((h + 11) % 12) + 1}:00 ${h < 12 ? "am" : "pm"}`;

export const fmtDuration = (min: number) =>
  min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} m`;

export type OfficeStatus =
  | { open: true; todayId: string; closesInMin: number; closeHour: number }
  | { open: false; todayId: string; opensHour: number; opensDay: string };

function lagosClock(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return {
    day: DAY_INDEX[get("weekday")] ?? 0,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function getOfficeStatus(now: Date = new Date()): OfficeStatus {
  const { day, minutes } = lagosClock(now);
  const today = groupFor(day);

  if (minutes >= today.open * 60 && minutes < today.close * 60) {
    return {
      open: true,
      todayId: today.id,
      closesInMin: today.close * 60 - minutes,
      closeHour: today.close,
    };
  }

  const add = minutes < today.open * 60 ? 0 : 1;
  const nextDay = (day + add) % 7;
  return {
    open: false,
    todayId: today.id,
    opensHour: groupFor(nextDay).open,
    opensDay: add === 0 ? "today" : add === 1 ? "tomorrow" : DAY_NAME[nextDay],
  };
}

/* -------------------------------------------------------------------------- */
/*  Intents (drive guidance, subject suggestions and conditional fields)      */
/* -------------------------------------------------------------------------- */

export type IntentId = "general" | "courses" | "support" | "partnership" | "other";

export interface Intent {
  id: IntentId;
  label: string;
  icon: LucideIcon;
  guidance: string;
  placeholder: string;
  subjects: string[];
}

export const INTENTS: Intent[] = [
  {
    id: "general",
    label: "General",
    icon: MessageCircle,
    guidance: "Tell us what's on your mind and we'll route it to the right person.",
    placeholder: "Tell us more about your inquiry…",
    subjects: [],
  },
  {
    id: "courses",
    label: "Courses",
    icon: GraduationCap,
    guidance:
      "Mention the programme you're considering and whether you prefer online, physical or hybrid classes. It gets you a more specific reply.",
    placeholder: "Which programme are you considering, and what would you like to know?",
    subjects: ["Programme fees and schedule", "Online, physical or hybrid classes", "How do I enrol?"],
  },
  {
    id: "support",
    label: "Support",
    icon: LifeBuoy,
    guidance:
      "Tell us which page you were on and what you expected to happen. If you can share a screenshot, say so and we'll ask for it.",
    placeholder: "What happened, and what did you expect to happen?",
    subjects: ["I can't sign in", "Payment issue", "A lesson won't load"],
  },
  {
    id: "partnership",
    label: "Partnerships",
    icon: Handshake,
    guidance:
      "We work with universities and corporations. Tell us about your organisation and what you have in mind.",
    placeholder: "Tell us about your organisation and the partnership you have in mind…",
    subjects: ["University partnership", "Corporate training"],
  },
  {
    id: "other",
    label: "Other",
    icon: Sparkles,
    guidance: "Anything else is welcome here.",
    placeholder: "How can we help?",
    subjects: [],
  },
];

export const PROGRAMMES = [
  "ICAN",
  "ACCA",
  "CIMA",
  "CITN",
  "Diploma programmes",
  "Not sure yet",
] as const;

/* -------------------------------------------------------------------------- */
/*  FAQs                                                                      */
/* -------------------------------------------------------------------------- */

export type FaqTopic = "courses" | "payments" | "support" | "partnerships";

export interface Faq {
  id: string;
  topic: FaqTopic;
  question: string;
  answer: string;
}

export const FAQ_TOPICS: { id: FaqTopic | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "courses", label: "Courses" },
  { id: "payments", label: "Payments" },
  { id: "support", label: "Support" },
  { id: "partnerships", label: "Partnerships" },
];

export const FAQS: Faq[] = [
  {
    id: "response",
    topic: "support",
    question: "How quickly will I receive a response?",
    answer:
      "We aim to respond to all inquiries within 24–48 hours during business days. For urgent matters, please call us directly.",
  },
  {
    id: "call",
    topic: "support",
    question: "Can I schedule a call with your team?",
    answer:
      "Absolutely! Mention your preferred time in the message, and we'll arrange a call that works for both of us.",
  },
  {
    id: "programmes",
    topic: "courses",
    question: "What programmes do you offer?",
    answer:
      "We offer professional accounting certifications including ICAN, ACCA, CIMA and CITN, as well as comprehensive diploma programmes.",
  },
  {
    id: "online",
    topic: "courses",
    question: "Are your courses available online?",
    answer:
      "Yes. We offer flexible learning options including online, physical and hybrid modes to suit your schedule.",
  },
  {
    id: "partners",
    topic: "partnerships",
    question: "Do you offer institutional partnerships?",
    answer:
      "Yes! We work with universities and corporations. Contact us for enterprise solutions and partnership opportunities.",
  },
  {
    id: "payment",
    topic: "payments",
    question: "What payment methods do you accept?",
    answer:
      "We accept bank transfers, card payments and instalment plans. Contact us for more payment options.",
  },
];

/* -------------------------------------------------------------------------- */
/*  Form model + validation                                                   */
/* -------------------------------------------------------------------------- */

export type PreferredContact = "email" | "phone" | "whatsapp";

export interface ContactValues {
  intent: IntentId;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  programme: string;
  subject: string;
  message: string;
  preferred: PreferredContact;
  /** Honeypot. Real people never see or fill this. */
  website: string;
}

export const EMPTY_VALUES: ContactValues = {
  intent: "general",
  name: "",
  email: "",
  phone: "",
  organisation: "",
  programme: "",
  subject: "",
  message: "",
  preferred: "email",
  website: "",
};

export type FieldKey = "name" | "email" | "phone" | "organisation" | "subject" | "message";
export type Errors = Partial<Record<keyof ContactValues, string>>;

export const FIELD_ORDER: FieldKey[] = [
  "name",
  "email",
  "phone",
  "organisation",
  "subject",
  "message",
];

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 1500;

/** "0701 458 0375" / "234701…" / "00234…" → "+2347014580375". */
export function normalizePhone(raw: string): string {
  let s = raw.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (s.startsWith("+")) return s;
  if (s.startsWith("234")) return `+${s}`;
  if (s.startsWith("0") && s.length === 11) return `+234${s.slice(1)}`;
  return s;
}

const isValidPhone = (raw: string) => /^\+\d{8,15}$/.test(normalizePhone(raw));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validate(v: ContactValues): Errors {
  const e: Errors = {};

  const name = v.name.trim();
  if (!name) e.name = "Please tell us your name";
  else if (name.length < 2) e.name = "Name must be at least 2 characters";

  const email = v.email.trim();
  if (!email) e.email = "We need an email address to reply to";
  else if (!EMAIL_RE.test(email)) e.email = "That email address doesn't look right";

  const phone = v.phone.trim();
  if (phone) {
    if (!isValidPhone(phone)) e.phone = "Enter a valid phone number, e.g. 0701 458 0375";
  } else if (v.preferred !== "email") {
    e.phone = `A phone number is needed to reach you by ${v.preferred === "phone" ? "call" : "WhatsApp"}`;
  }

  if (v.intent === "partnership" && !v.organisation.trim()) {
    e.organisation = "Which organisation are you writing from?";
  }

  const subject = v.subject.trim();
  if (!subject) e.subject = "Add a short subject";
  else if (subject.length < 5) e.subject = "Subject must be at least 5 characters";

  const message = v.message.trim();
  if (!message) e.message = "Please write a message";
  else if (message.length < MESSAGE_MIN)
    e.message = `A little more detail helps (${MESSAGE_MIN - message.length} more characters)`;
  else if (message.length > MESSAGE_MAX) e.message = `Please keep it under ${MESSAGE_MAX} characters`;

  return e;
}
// src/app/(auth)/template.tsx
// Unlike layout.tsx, a template REMOUNTS on every navigation, which replays the
// staggered slide-in on the form side while the image panel stays put.
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="auth-in flex flex-col gap-6">{children}</div>;
}
// src/components/theme/ThemeScript.tsx
// Server component. Renders once in <head>: applies the saved appearance
// before first paint so dark mode / presets never flash.
import { appearanceInitScript } from "@/lib/appearance";

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: appearanceInitScript() }} />;
}

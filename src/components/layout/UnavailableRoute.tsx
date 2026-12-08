import { notFound } from "next/navigation";

/**
 * Explicitly marks unfinished routes as unavailable.
 * Replace this with the real feature page when its API and permissions are ready.
 */
export function UnavailableRoute(): never {
  notFound();
}

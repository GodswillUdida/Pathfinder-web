/**
 * Programme cover-image upload.
 *
 * The editor UI (drop zone, validation, preview, save flow) is complete and calls
 * `uploadProgramImage` only when `isImageUploadConfigured` is true. The backend
 * upload contract is not visible from the frontend repo, so this adapter is the one
 * place left to connect: POST the file to the real upload route and return the
 * public URL the backend stores in `image`.
 */
export const isImageUploadConfigured = false;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadProgramImage(_file: File): Promise<string> {
  throw new Error("Image upload isn’t connected to the backend yet. Paste an image address instead.");
}
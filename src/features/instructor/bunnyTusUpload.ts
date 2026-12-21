export interface BunnyTusCredentials {
  videoId: string;
  libraryId: string;
  expirationTime: number;
  signature: string;
  endpoint: string;
}

const CHUNK_SIZE = 8 * 1024 * 1024;
const RETRY_DELAYS = [1_000, 3_000, 5_000, 10_000, 20_000];

function encodeMetadata(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

class TusRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "TusRequestError";
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(new DOMException("Upload aborted", "AbortError"));
    }, { once: true });
  });
}

export async function uploadBunnyTus(
  file: File,
  credentials: BunnyTusCredentials,
  topicId: string,
  onProgress: (percentage: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const storageKey = `pathfinder:tus:${topicId}:${file.name}:${file.size}:${file.lastModified}`;
  const headers = {
    AuthorizationSignature: credentials.signature,
    AuthorizationExpire: String(credentials.expirationTime),
    VideoId: credentials.videoId,
    LibraryId: credentials.libraryId,
    "Tus-Resumable": "1.0.0",
  };
  let uploadUrl = localStorage.getItem(storageKey);

  if (!uploadUrl) {
    const metadata = [
      `filetype ${encodeMetadata(file.type || "application/octet-stream")}`,
      `title ${encodeMetadata(file.name)}`,
    ].join(",");
    const response = await fetch(credentials.endpoint, {
      method: "POST",
      headers: { ...headers, "Upload-Length": String(file.size), "Upload-Metadata": metadata },
      signal,
    });
    if (!response.ok) throw new TusRequestError(`Bunny upload initialisation failed (${response.status}).`, response.status);
    const location = response.headers.get("Location");
    if (!location) throw new Error("Bunny did not return a resumable upload URL.");
    uploadUrl = new URL(location, credentials.endpoint).toString();
    localStorage.setItem(storageKey, uploadUrl);
  }

  let retry = 0;
  while (true) {
    if (signal?.aborted) throw new DOMException("Upload aborted", "AbortError");
    try {
      const head = await fetch(uploadUrl, { method: "HEAD", headers, signal });
      if (!head.ok) {
        if (head.status === 404) {
          localStorage.removeItem(storageKey);
          throw new TusRequestError("The resumable upload expired. Start a new upload.", 404);
        }
        throw new TusRequestError(`Could not resume upload (${head.status}).`, head.status);
      }
      const offset = Number(head.headers.get("Upload-Offset") ?? "0");
      if (!Number.isFinite(offset) || offset < 0 || offset > file.size) {
        throw new Error("Bunny returned an invalid upload offset.");
      }
      onProgress(Math.min(100, Math.round((offset / file.size) * 100)));
      if (offset === file.size) {
        localStorage.removeItem(storageKey);
        onProgress(100);
        return;
      }
      const chunk = file.slice(offset, Math.min(offset + CHUNK_SIZE, file.size));
      const patch = await fetch(uploadUrl, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/offset+octet-stream", "Upload-Offset": String(offset) },
        body: chunk,
        signal,
      });
      if (!patch.ok) throw new TusRequestError(`Bunny upload chunk failed (${patch.status}).`, patch.status);
      const nextOffset = Number(patch.headers.get("Upload-Offset"));
      if (!Number.isFinite(nextOffset) || nextOffset <= offset) {
        throw new Error("Bunny did not acknowledge the uploaded chunk.");
      }
      onProgress(Math.min(100, Math.round((nextOffset / file.size) * 100)));
      retry = 0;
    } catch (error) {
      if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
      if (error instanceof TusRequestError && error.status >= 400 && error.status < 500 && error.status !== 409 && error.status !== 423) throw error;
      if (retry >= RETRY_DELAYS.length) throw error;
      await delay(RETRY_DELAYS[retry++], signal);
    }
  }
}

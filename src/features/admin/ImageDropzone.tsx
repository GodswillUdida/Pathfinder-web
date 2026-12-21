"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { ActionButton } from "@/features/admin/ui";
import { cn } from "@/lib/utils";
import { ProgramThumb } from "./ProgramThumb";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "./programImageUpload";

interface ImageDropzoneProps {
  file: File | null;
  /** Existing image address, shown when no new file is chosen. */
  currentUrl: string;
  title: string;
  /** False when the backend upload is not connected yet. */
  enabled: boolean;
  error?: string;
  onSelect: (file: File) => void;
  onReject: (message: string) => void;
  onClear: () => void;
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function ImageDropzone({
  file,
  currentUrl,
  title,
  enabled,
  error,
  onSelect,
  onReject,
  onClear,
}: ImageDropzoneProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const accept = (candidate: File | undefined) => {
    if (!candidate) return;
    if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(candidate.type)) {
      onReject("Use a PNG, JPG or WebP image.");
      return;
    }
    if (candidate.size > MAX_IMAGE_BYTES) {
      onReject(`That image is ${formatSize(candidate.size)}. The limit is ${formatSize(MAX_IMAGE_BYTES)}.`);
      return;
    }
    onSelect(candidate);
  };

  const hasImage = Boolean(file || currentUrl);

  return (
    <div className="grid gap-1.5">
      <span id={`${id}-label`} className="text-sm font-medium text-foreground">
        Cover image (optional)
      </span>
      <div
        onDragOver={(event) => {
          if (!enabled) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (enabled) accept(event.dataTransfer.files[0]);
        }}
        className={cn(
          "grid gap-3 rounded-lg border border-dashed border-input bg-muted/30 p-3 transition-colors",
          dragging && "border-primary bg-primary/5",
        )}
      >
        {hasImage ? (
          <div className="grid gap-3">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt=""
                className="h-36 w-full rounded-md border border-border bg-muted object-cover"
              />
            ) : (
              <ProgramThumb key={currentUrl} title={title} image={currentUrl} className="h-36 w-full" />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 truncate text-xs text-muted-foreground">
                {file ? `${file.name} · ${formatSize(file.size)}` : "Current image"}
              </p>
              <div className="flex gap-2">
                {enabled ? (
                  <ActionButton onClick={() => inputRef.current?.click()}>Replace</ActionButton>
                ) : null}
                <ActionButton variant="danger" onClick={onClear}>
                  Remove
                </ActionButton>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-2 py-4 text-center">
            <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            {enabled ? (
              <>
                <p className="text-sm text-foreground">Drag an image here, or choose a file</p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG or WebP, up to {formatSize(MAX_IMAGE_BYTES)}.
                </p>
                <ActionButton onClick={() => inputRef.current?.click()}>Choose file</ActionButton>
              </>
            ) : (
              <p className="max-w-xs text-xs leading-5 text-muted-foreground">
                File upload isn’t connected to the backend yet. Paste an image address below instead.
              </p>
            )}
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            accept(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs leading-5 text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
// types/curriculum.ts
// Curriculum UI helpers. Canonical models live in domain.ts.

import type { ModuleWithTopics, TopicWithRelations, VideoStatus } from "./domain";

export type { TopicWithRelations as Topic, ModuleWithTopics as Module };

export const DND_TYPE = {
  MODULE: "module",
  TOPIC: "topic",
} as const;

export const MODULE_GROUP = "modules";

export interface CreateModuleInput {
  title: string;
  description?: string;
  position?: number;
}

export type UpdateModuleInput = Partial<CreateModuleInput>;

/**
 * Create topic — video is required by the API (multipart field "video").
 * Convert to FormData in the mutation.
 */
export interface CreateTopicInput {
  title: string;
  description?: string;
  video: File;
  resources?: string[];
}

export interface UpdateTopicInput {
  title?: string;
  description?: string;
  resources?: string[];
  position?: number;
}

export interface ReplaceTopicVideoInput {
  video: File;
}

export type VideoAssetStatus = VideoStatus;
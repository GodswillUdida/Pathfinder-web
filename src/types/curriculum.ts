// types/curriculum.ts
// Curriculum request DTOs and UI helpers. Canonical models live in domain.ts.

import type {
  ModuleWithTopics,
  ResourceType,
  TopicContentType,
  TopicWithRelations,
  VideoStatus,
} from "./domain";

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

export type TopicResourceCreateEntry =
  | { type: "LINK"; title: string; url: string }
  | { type: Exclude<ResourceType, "LINK">; title: string };

export type TopicResourceUpdateEntry =
  | { action: "UPDATE"; id: string; title?: string }
  | { action: "ADD"; type: "LINK"; title: string; url: string }
  | { action: "ADD"; type: Exclude<ResourceType, "LINK">; title: string };

/**
 * JSON body for POST /topics/module/:moduleId.
 * Video uploads use the TUS credentials flow; resource bytes are sent
 * separately as multipart resourceFiles in the same create/update request.
 */
export interface CreateTopicInput {
  title: string;
  contentType?: TopicContentType;
  contentBody?: string;
  contentUrl?: string;
  position?: number;
  resources?: TopicResourceCreateEntry[];
}

export interface CreateTopicFiles {
  video?: File;
  resourceFiles?: File[];
}

export interface UpdateTopicInput {
  title?: string;
  position?: number;
  resources?: TopicResourceUpdateEntry[];
}

export interface ReplaceTopicVideoInput {
  video: File;
}

export type VideoAssetStatus = VideoStatus;

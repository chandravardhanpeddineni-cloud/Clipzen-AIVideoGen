export type ProjectStatus = 'draft' | 'reviewing' | 'rendering' | 'completed' | 'failed' | 'cancelled';
export type VoiceKey = 'indian-male' | 'indian-female';
export type ProjectCard = {
  id: string;
  title: string;
  status: ProjectStatus;
  thumbnailUrl: string | null;
  durationMs: number | null;
  createdAt: string;
  updatedAt: string;
};
export type Project = ProjectCard & {
  revision: number;
  topic: string;
  notes: string;
  sourceUrl: string | null;
  voiceKey: VoiceKey;
  currentVersionId: string | null;
  approvedVersionId: string | null;
  latestReadyVideoId: string | null;
  activeJobId: string | null;
};
export type ProjectPage = {items: ProjectCard[]; nextCursor: string | null};

import type {TimedScene} from '../types';
import type {VoiceKey} from '../projects/types';

export type CaptionEntry = {id: string; startMs: number; endMs: number; text: string};
export type CaptionTrack = {id: string; projectId: string; voiceoverId: string; revision: number; entries: CaptionEntry[]; edited: boolean; createdAt: string};
export type Voiceover = {id: string; projectId: string; versionId: string; voiceKey: VoiceKey; durationMs: number; scenes: TimedScene[]; trackId: string; createdAt: string};
export type Video = {id: string; projectId: string; versionId: string; voiceoverId: string; trackId: string; captionRevision: number; durationMs: number; width: number; height: number; fps: number; createdAt: string; file: string};
export type WorkInput = {versionId: string; instruction?: string; voiceoverId?: string; trackId?: string; captionRevision?: number};

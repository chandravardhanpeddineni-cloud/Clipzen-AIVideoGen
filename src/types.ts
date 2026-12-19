import type {Illustration} from './visuals/spec';
export type VisualKind = 'flow' | 'steps' | 'compare' | 'cycle' | 'highlight';
export type Scene = {
  title: string;
  narration: string;
  visual: VisualKind;
  labels: string[];
  role?: 'intro' | 'explanation' | 'recap';
  illustration?: Illustration;
};
export type Plan = {title: string; scenes: Scene[]};
export type Caption = {text: string; start: number; end: number};
export type TimedScene = Scene & {
  durationInFrames: number;
  audio: string;
  captions: Caption[];
};
export type VideoProps = {title: string; scenes: TimedScene[]; narrationAudio?: string};

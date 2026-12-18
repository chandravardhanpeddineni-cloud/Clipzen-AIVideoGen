import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimedScene} from '../types';
import {Browser, Label, Server, border, forest, muted, ochre, pale, paper, sage, terracotta} from './InternetDiagram';

const ease = (n: number) => { const p = Math.max(0, Math.min(1, n)); return p * p * (3 - 2 * p); };

export const OpeningDiagram: React.FC<{scene: TimedScene; internet: boolean}> = ({scene, internet}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const duration = scene.durationInFrames / fps;
  const progress = ease((t - duration * 0.28) / (duration * 0.55));
  return <svg viewBox="0 0 920 860" width="100%" height="100%" role="img" aria-label="Topic overview">
    <Label x={460} y={100} size={30} color={terracotta}>{scene.role === 'recap' ? 'Key takeaway' : 'What we’ll explore'}</Label>
    {internet ? <>
      <path d="M350 355 Q460 200 570 355" fill="none" stroke={terracotta} strokeWidth="6" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress}/>
      <path d="M570 510 Q460 665 350 510" fill="none" stroke={sage} strokeWidth="6" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress}/>
      <Browser x={25} y={300} w={320} h={180}/>
      <Server x={610} y={310} w={240}/>
      <Label x={185} y={535} size={29}>Browser</Label><Label x={730} y={535} size={29}>Server</Label>
      <Label x={460} y={222} size={26} color={terracotta}>Request</Label>
      <Label x={460} y={658} size={26} color={sage}>Response</Label>
      {progress > 0 && progress < 1 && <circle cx={350 + 220 * progress} cy={355 * (1 - progress) ** 2 + 2 * 200 * progress * (1 - progress) + 355 * progress ** 2} r="12" fill={ochre} stroke={terracotta} strokeWidth="3"/>}
    </> : <>
      {scene.labels.map((label, i) => {
        const y = 190 + i * 190;
        const reveal = ease((t - i * duration * 0.15) / 0.7);
        return <g key={label} opacity={reveal}>
          <rect x="130" y={y} width="660" height="130" rx="14" fill={paper} stroke={border} strokeWidth="3"/>
          <circle cx="205" cy={y + 65} r="38" fill={i === 1 ? ochre : pale}/>
          <Label x={205} y={y + 76} size={29} color={forest}>{i + 1}</Label>
          <Label x={280} y={y + 76} size={32} anchor="start">{label}</Label>
        </g>;
      })}
    </>}
    <path d="M165 745 H755" stroke={border} strokeWidth="4" strokeLinecap="round"/>
    <path d={`M165 745 H${165 + 590 * progress}`} stroke={terracotta} strokeWidth="4" strokeLinecap="round"/>
    <Label x={460} y={797} size={25} color={muted}>{scene.role === 'recap' ? 'Remember the main idea' : 'Follow the explanation'}</Label>
  </svg>;
};

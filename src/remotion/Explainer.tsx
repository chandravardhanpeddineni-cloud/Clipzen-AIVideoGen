import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimedScene, VideoProps} from '../types';
import {AnimatedInternetDiagram, internetSceneTitles} from './AnimatedInternetDiagram';
import {OpeningDiagram} from './OpeningDiagram';
import {ConceptIllustration} from './ConceptIllustration';
import {MemoryDiagram} from './MemoryDiagram';
import {parseIllustration, legacyIllustration} from '../visuals/spec';

const ink = '#204638';
const muted = '#536353';
const accent = '#204638';
const clamp = (value: number) => Math.max(0, Math.min(1, value));

const Diagram: React.FC<{scene: TimedScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const count = scene.labels.length;
  const positions = scene.visual === 'cycle' && count === 3
    ? [[430, 110], [690, 450], [170, 450]]
    : count === 2 ? [[240, 310], [620, 310]] : [[145, 310], [430, 310], [715, 310]];
  const links = scene.visual === 'cycle' && count === 3 ? [[0, 1], [1, 2], [2, 0]] : Array.from({length: count - 1}, (_, i) => [i, i + 1]);
  return <svg width="860" height="650" viewBox="0 0 860 650">
    <defs>
      <marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill={accent}/></marker>
    </defs>
    {scene.visual !== 'compare' && links.map(([a, b], i) => {
      const [x1, y1] = positions[a]; const [x2, y2] = positions[b];
      const length = Math.hypot(x2 - x1, y2 - y1);
      const dx = (x2 - x1) / length; const dy = (y2 - y1) / length;
      const progress = clamp((frame - 15 - i * 12) / 24);
      const sx = x1 + dx * 89; const sy = y1 + dy * 89;
      const ex = x2 - dx * 92; const ey = y2 - dy * 92;
      return <g key={i} opacity={progress}>
        <line x1={sx} y1={sy} x2={sx + (ex - sx) * progress} y2={sy + (ey - sy) * progress} stroke={accent} strokeWidth="4" strokeLinecap="round" markerEnd="url(#arrow)" />
      </g>;
    })}
    {positions.slice(0, count).map(([x, y], i) => {
      const appear = spring({frame: Math.max(0, frame - i * 12), fps, config: {damping: 16}});
      const color = accent;
      return <g key={i} transform={`translate(${x} ${y}) scale(${0.72 + 0.28 * appear})`} opacity={appear}>
        <circle r="77" fill="#e8dfcd" stroke={color} strokeWidth="2" />
        {scene.visual === 'steps' || scene.visual === 'highlight' ?
          <text y="19" textAnchor="middle" fill={color} fontSize="56" fontWeight="700">{String(i + 1).padStart(2, '0')}</text> :
          <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            {i === 0 ? <><rect x="-36" y="-27" width="72" height="45" rx="6"/><path d="M-20 31 H20 M0 18 V31"/></> :
              i === 1 ? <><circle r="30"/><path d="M-29 0 H29 M0 -30 Q-25 0 0 30 Q25 0 0 -30"/></> :
              <><rect x="-31" y="-34" width="62" height="68" rx="7"/><path d="M-20 -12 H20 M-20 10 H20"/></>}
          </g>}
        <text y="116" textAnchor="middle" fill={ink} fontSize={Math.min(31, 250 / Math.max(8, scene.labels[i].length) * 1.65)} fontWeight="600">{scene.labels[i]}</text>
      </g>;
    })}
  </svg>;
};

const SceneView: React.FC<{scene: TimedScene; index: number; total: number; title: string}> = ({scene, index, total, title}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 18}});
  const time = frame / fps;
  const caption = scene.captions.find(c => time >= c.start && time < c.end);
  const useInternetDiagram = title.toLowerCase() === 'how the internet works' && internetSceneTitles.includes(scene.title);
  const memorySceneIndex = ['introduction to memory', 'what is ram?', 'understanding rom', 'comparing performance', 'when do we use them?', 'recap of memory types'].indexOf(scene.title.trim().toLowerCase());
  const useMemoryDiagram = /\bram\b/i.test(title) && /\brom\b/i.test(title) && memorySceneIndex >= 0;
  const illustration = parseIllustration(scene.illustration) ?? legacyIllustration(scene);
  const isOverview = scene.role === 'intro' || scene.role === 'recap';
  const progress = interpolate(frame, [0, scene.durationInFrames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: '#f4efe3', color: ink, fontFamily: '"Avenir Next", Avenir, "Segoe UI", sans-serif', overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 76, right: 76, top: 78, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, letterSpacing: 3, fontWeight: 600}}>
      <span style={{color: accent}}>CLIPZEN</span><span style={{color: muted, letterSpacing: 2}}>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
    </div>
    <div style={{position: 'absolute', top: 180, left: 76, right: 76, opacity: enter, transform: `translateY(${(1 - enter) * 25}px)`}}>
      <div style={{color: '#a54b2c', fontSize: 23, letterSpacing: 3, fontWeight: 700, marginBottom: 18}}>{scene.role === 'intro' ? 'TODAY’S TOPIC' : scene.role === 'recap' ? 'RECAP' : 'FIELD NOTES'}</div>
      <div style={{fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 72, lineHeight: 1.08, fontWeight: 700, letterSpacing: -1.5}}>{scene.title}</div>
    </div>
    <div style={{position: 'absolute', top: 420, left: 60, width: 960, height: 990, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
      <svg aria-hidden="true" viewBox="0 0 960 260" preserveAspectRatio="none" style={{position: 'absolute', bottom: 0, width: '100%', height: '28%', opacity: 0.7}}>
        {[0, 1, 2, 3].map(i => <path key={i} d={`M0 ${42 + i * 35} Q220 ${-30 + i * 35} 470 ${64 + i * 35} T960 ${52 + i * 35}`} fill="none" stroke="#ded3bc" strokeWidth="2"/>)}
      </svg>
      {useMemoryDiagram ? <MemoryDiagram scene={scene} index={memorySceneIndex}/> : useInternetDiagram || (isOverview && title.toLowerCase() === 'how the internet works') ? (isOverview ? <OpeningDiagram scene={scene} internet/> : <AnimatedInternetDiagram scene={scene}/>) : illustration ? <ConceptIllustration scene={{...scene, illustration}}/> : isOverview ? <OpeningDiagram scene={scene} internet={title.toLowerCase() === 'how the internet works'}/> : useInternetDiagram ? <AnimatedInternetDiagram scene={scene}/> : <Diagram scene={scene}/>}
    </div>
    <div style={{position: 'absolute', top: 1460, left: 76, right: 76, minHeight: 150, display: 'flex', alignItems: 'center'}}>
      {caption && <div style={{background: '#204638', color: '#fffaf0', borderRadius: 7, padding: '20px 27px', fontSize: 40, lineHeight: 1.25, fontWeight: 600}}>{caption.text}</div>}
    </div>
    <div style={{position: 'absolute', left: 76, right: 76, bottom: 104, color: muted, fontSize: 25, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis'}}>{title}</div>
    <div style={{position: 'absolute', left: 76, right: 76, bottom: 72, height: 6, borderRadius: 5, background: '#d8ccb5'}}>
      <div style={{width: `${(index + progress) / total * 100}%`, height: '100%', background: '#c46240', borderRadius: 5}} />
    </div>
    {scene.audio && <Audio src={staticFile(scene.audio)} />}
  </AbsoluteFill>;
};

export const Explainer: React.FC<VideoProps> = ({title, scenes, narrationAudio}) => {
  let offset = 0;
  return <AbsoluteFill>{narrationAudio && <Audio src={staticFile(narrationAudio)}/>}{scenes.map((scene, index) => {
    const from = offset;
    offset += scene.durationInFrames;
    return <Sequence key={index} from={from} durationInFrames={scene.durationInFrames}><SceneView scene={scene} index={index} total={scenes.length} title={title}/></Sequence>;
  })}</AbsoluteFill>;
};

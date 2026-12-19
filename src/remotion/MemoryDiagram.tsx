import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimedScene} from '../types';
import {Label, forest as F, sage as S, terracotta as T, ochre as O, paper as P, pale as B, border as D, muted as M} from './InternetDiagram';

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => {const p = clamp(n); return p * p * (3 - 2 * p);};
function spokenTime(scene: TimedScene, phrase: string, fallback: number) {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const words = scene.captions.flatMap(c => {
    const parts = c.text.split(/\s+/);
    return parts.map((word, i) => ({word: clean(word), time: c.start + (c.end - c.start) * i / parts.length}));
  });
  const target = phrase.split(/\s+/).map(clean);
  const found = words.findIndex((_, i) => target.every((word, j) => words[i + j]?.word === word));
  return found < 0 ? fallback : words[found].time;
}

function RamStick({x, y, w, data = 1}: {x: number; y: number; w: number; data?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${w / 480})`}>
    <path d="M3 8H477V136H3V88H12V63H3Z" fill="#a6b796" stroke={F} strokeWidth="3"/>
    <path d="M16 19H464M17 112H464M22 28V100M457 28V100" stroke={S} strokeWidth="2" fill="none"/>
    {[0, 1, 2, 3, 4, 5].map(i => <g key={i} transform={`translate(${34 + i * 70} 29)`}>
      <rect x="2" y="3" width="55" height="66" rx="4" fill={D}/>
      <rect width="54" height="65" rx="4" fill={F} stroke={F} strokeWidth="2"/>
      {[0, 1, 2].map(row => [0, 1, 2].map(col =>
        <rect key={row + '-' + col} x={7 + col * 14} y={9 + row * 15} width="9" height="9" rx="2"
          fill={S} opacity={data > (i * 9 + row * 3 + col) / 54 ? .95 : .16}/>))}
    </g>)}
    {Array.from({length: 32}, (_, i) => <rect key={i} x={17 + i * 14} y="116" width="9" height="17" rx="1" fill={O}/>)}
    <path d="M233 116V138" stroke="#a6b796" strokeWidth="8"/>
  </g>;
}
function RomChip({x, y, size, data = 1}: {x: number; y: number; size: number; data?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${size / 200})`}>
    {Array.from({length: 7}, (_, i) => <g key={i} fill={O} stroke={F} strokeWidth="1.5">
      <rect x={20 + i * 24} y="0" width="11" height="22" rx="2"/>
      <rect x={20 + i * 24} y="178" width="11" height="22" rx="2"/>
      <rect x="0" y={20 + i * 24} width="22" height="11" rx="2"/>
      <rect x="178" y={20 + i * 24} width="22" height="11" rx="2"/>
    </g>)}
    <rect x="19" y="19" width="162" height="162" rx="12" fill={F} stroke={F} strokeWidth="3"/>
    <rect x="31" y="31" width="138" height="138" rx="6" fill="#c2d0ad" stroke={S} strokeWidth="3"/>
    <circle cx="42" cy="42" r="5" fill={T}/>
    {Array.from({length: 16}, (_, i) => <rect key={i} x={48 + (i % 4) * 27} y={50 + Math.floor(i / 4) * 27}
      width="20" height="20" rx="3" fill={S} opacity={data > i / 16 ? .95 : .17}/>)}
  </g>;
}
function Monitor({x, y, w, apps = 0}: {x: number; y: number; w: number; apps?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${w / 320})`}>
    <rect x="5" y="6" width="310" height="178" rx="13" fill={D}/>
    <rect width="310" height="178" rx="13" fill={F} stroke={F} strokeWidth="3"/>
    <rect x="12" y="12" width="286" height="143" rx="6" fill={P}/>
    <path d="M135 178L126 198H184L175 178M104 199H206" fill={S} stroke={F} strokeWidth="4" strokeLinejoin="round"/>
    {[0, 1, 2].map(i => <g key={i} opacity={ease(apps * 4 - i)}>
      <rect x={30 + i * 88} y="36" width="66" height="82" rx="7" fill={i === 1 ? B : '#c2d0ad'} stroke={S} strokeWidth="2"/>
      <path d={`M${42 + i * 88} 89h42m-42 12h29`} stroke={F} strokeWidth="3" strokeLinecap="round"/>
    </g>)}
  </g>;
}
function Power({x, y, on}: {x: number; y: number; on: number}) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="32" fill={P} stroke={on > .5 ? S : D} strokeWidth="4"/>
    <path d="M-13 -12A19 19 0 1 0 13 -12M0 -21V0" fill="none" stroke={on > .5 ? S : T} strokeWidth="5" strokeLinecap="round"/>
  </g>;
}
function DataGrid({x, y, width, amount}: {x: number; y: number; width: number; amount: number}) {
  const gap = width / 12;
  return <g>{Array.from({length: 24}, (_, i) => <rect key={i} x={x + (i % 12) * gap} y={y + Math.floor(i / 12) * gap}
    width={gap - 5} height={gap - 5} rx="4" fill={i % 3 === 0 ? O : S} stroke={F} strokeWidth="1.5"
    opacity={amount > i / 24 ? .9 : .08}/>)}</g>;
}
function DeskComparison({progress}: {progress: number}) {
  const desk = ease(progress * 2), manual = ease(progress * 2 - 1);
  return <g>
    <rect x="30" y="28" width="860" height="360" rx="22" fill={P} stroke={D} strokeWidth="3"/>
    <Label x={72} y={80} anchor="start" color={F}>RAM · Working desk</Label>
    <path d="M90 257H425L471 288H120Z" fill="#c2d0ad" stroke={F} strokeWidth="4"/>
    <path d="M120 288V344M440 288V344" stroke={F} strokeWidth="9" strokeLinecap="round"/>
    {[0, 1, 2].map(i => <g key={i} opacity={desk} transform={`translate(${170 + i * 61} ${196 - i * 10 - (1 - desk) * 35}) rotate(-8)`}>
      <rect width="100" height="57" rx="5" fill={[O, S, T][i]} stroke={F} strokeWidth="3"/>
      <path d="M10 43H90" stroke={P} strokeWidth="3"/>
    </g>)}
    <Label x={650} y={207} color={M}>Books in use</Label>
    <rect x="30" y="416" width="860" height="390" rx="22" fill={P} stroke={D} strokeWidth="3"/>
    <Label x={72} y={468} anchor="start" color={F}>ROM · Stored manual</Label>
    <path d="M88 602H440L476 628H118Z" fill="#c2d0ad" stroke={F} strokeWidth="4"/>
    <rect x="119" y="628" width="330" height="132" rx="5" fill={B} stroke={F} strokeWidth="4"/>
    <g transform={`translate(${manual * 35} ${manual * 22})`}>
      <path d="M136 651H416V724H136Z" fill={S} stroke={F} strokeWidth="3"/>
      <rect x="196" y="660" width="146" height="48" rx="4" fill={O} stroke={F} strokeWidth="3"/>
      <path d="M207 695H329" stroke={P} strokeWidth="3"/>
    </g>
    <Label x={650} y={655} color={M}>Ready to refer to</Label>
  </g>;
}

export function MemoryDiagram({scene, index}: {scene: TimedScene; index: number}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;
  const duration = scene.durationInFrames / fps;
  const at = (phrase: string, fraction: number, seconds = .9) => ease((time - spokenTime(scene, phrase, duration * fraction)) / seconds);
  const pulse = .5 + .5 * Math.sin(time * 4);
  const off = at('turn off the power', .78);
  const load = at('currently using', .49);
  const firmware = at('essential instructions', .32);
  const boot = at('press the power button', .53);
  const apps = at('open an app', .14);
  const overview = index === 0;
  return <svg viewBox="0 0 920 860" width="100%" height="100%" role="img" aria-label="Animated comparison of working memory and persistent firmware">
    <defs><pattern id="memory-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke={D} strokeWidth="1" opacity=".5"/></pattern></defs>
    <rect x="28" y="25" width="864" height="795" rx="25" fill="url(#memory-grid)" opacity=".45"/>
    {overview && <>
      <Monitor x={270} y={45} w={380} apps={at('computer needs', .25)}/>
      <path d="M460 282V335H235V390M460 335H685V390" fill="none" stroke={D} strokeWidth="5" strokeLinecap="round"/>
      <g opacity={at('RAM and ROM', .55)}>
        <RamStick x={48} y={430} w={385}/><Label x={240} y={575} size={32}>RAM</Label>
        <RomChip x={590} y={399} size={190}/><Label x={685} y={655} size={32}>ROM</Label>
      </g>
      <Label x={240} y={710} size={26} color={M}>Working data</Label>
      <Label x={685} y={710} size={26} color={M}>Startup firmware</Label>
    </>}
    {index === 1 && <>
      <Label x={460} y={100} size={29} color={T}>Working memory</Label>
      <RamStick x={90} y={150} w={740} data={load * (1 - off)}/>
      <path d="M180 408H740" stroke={D} strokeWidth="3"/>
      <Label x={460} y={465} size={29} color={F}>Active data</Label>
      <DataGrid x={225} y={495} width={480} amount={load * (1 - off)}/>
      <Power x={130} y={543} on={1 - off}/>
      <Label x={130} y={605} size={24} color={M}>{off > .5 ? 'Off' : 'On'}</Label>
      <Label x={460} y={730} size={28} color={off > .5 ? T : M}>{off > .5 ? 'Data cleared' : 'Data in use'}</Label>
    </>}
    {index === 2 && <>
      <Label x={460} y={88} size={29} color={T}>Persistent firmware</Label>
      <RomChip x={282} y={120} size={356} data={1}/>
      <g opacity={firmware}><path d="M460 485V530" stroke={S} strokeWidth="4"/><Label x={460} y={573} size={28}>Startup instructions</Label></g>
      <Power x={200} y={684} on={1 - at('no electricity', .77)}/>
      <DataGrid x={330} y={638} width={300} amount={1}/>
      <Label x={510} y={758} size={26} color={S}>Data retained</Label>
    </>}
    {index === 3 && <DeskComparison progress={clamp(time / Math.max(duration * .8, 1))}/>}
    {index === 4 && <>
      <Monitor x={275} y={65} w={370} apps={boot * .45 + apps * .55}/>
      <Power x={140} y={210} on={boot}/>
      <path d="M460 300V375H235V435M460 375H685V435" fill="none" stroke={D} strokeWidth="4"/>
      <path d="M460 300V375H235V435" fill="none" stroke={T} strokeWidth="5" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - boot}/>
      <RomChip x={145} y={448} size={180}/><Label x={235} y={665} size={28}>ROM</Label>
      <RamStick x={520} y={470} w={330} data={apps}/><Label x={685} y={665} size={28}>RAM</Label>
      <Label x={235} y={716} size={24} color={M}>Boot instructions</Label>
      <Label x={685} y={716} size={24} color={M}>Open app data</Label>
    </>}
    {index === 5 && <>
      <rect x="40" y="70" width="840" height="320" rx="22" fill={P} stroke={D} strokeWidth="3"/>
      <RamStick x={75} y={155} w={375} data={.65 + .3 * pulse}/>
      <Label x={645} y={186} size={33}>RAM</Label><Label x={645} y={235} size={26} color={M}>Temporary</Label>
      <Label x={645} y={278} size={26} color={M}>Active tasks</Label>
      <rect x="40" y="430" width="840" height="320" rx="22" fill={P} stroke={D} strokeWidth="3"/>
      <RomChip x={130} y={477} size={210}/>
      <Label x={645} y={545} size={33}>ROM</Label><Label x={645} y={594} size={26} color={M}>Persistent</Label>
      <Label x={645} y={637} size={26} color={M}>Startup data</Label>
    </>}
  </svg>;
}

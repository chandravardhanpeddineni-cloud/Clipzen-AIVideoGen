import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimedScene} from '../types';
import {Browser, File, Label, Packet, Router, Server, border, muted, pale, paper, ochre, forest, sage, terracotta} from './InternetDiagram';

export const internetSceneTitles = ['The Request Begins', 'Packet Breakdown', 'The Network Journey', 'Finding the Server', 'Packet Reassembly', 'The Final View'];
type Point = [number, number];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const phase = (time: number, start: number, duration: number) => {
  const p = clamp((time - start) / Math.max(0.15, duration));
  return p * p * (3 - 2 * p);
};

// Locate a spoken word in the timed caption groups.
function wordTime(scene: TimedScene, phrase: string, fallback: number): number {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const words = scene.captions.flatMap(c => {
    const tokens = c.text.split(/\s+/);
    return tokens.map((text, i) => ({text: clean(text), time: c.start + (c.end - c.start) * i / tokens.length}));
  });
  const target = phrase.split(/\s+/).map(clean);
  const found = words.findIndex((_, i) => target.every((word, j) => words[i + j]?.text === word));
  return found >= 0 ? words[found].time : fallback;
}

const Reveal: React.FC<{amount: number; children: React.ReactNode}> = ({amount, children}) =>
  <g opacity={amount} transform={`translate(0 ${(1 - amount) * 15})`}>{children}</g>;

function along(points: Point[], progress: number): Point {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let remaining = lengths.reduce((a, b) => a + b, 0) * clamp(progress);
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const ratio = lengths[i] ? clamp(remaining / lengths[i]) : 0;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * ratio, points[i][1] + (points[i + 1][1] - points[i][1]) * ratio];
    }
    remaining -= lengths[i];
  }
  return points[0];
}

const Route: React.FC<{points: Point[]; amount: number; color?: string}> = ({points, amount, color = terracotta}) => {
  if (amount <= 0) return null;
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const [x, y] = along(points, amount);
  return <g>
    <path d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - amount}/>
    {amount < 0.99 ? <circle cx={x} cy={y} r="10" fill={ochre} stroke={color} strokeWidth="3"/> : <circle cx={x} cy={y} r="5" fill={color}/>}
  </g>;
};

const WebPage: React.FC<{x: number; y: number; w: number; h: number; content: number}> = ({x, y, w, h, content}) =>
  <g transform={`translate(${x} ${y}) scale(${w / 640} ${h / 360})`}>
    <rect width="640" height="360" rx="18" fill={paper} stroke={forest} strokeWidth="3"/>
    <path d="M0 52 H640" stroke={border} strokeWidth="3"/>
    {[0, 1, 2].map(i => <circle key={i} cx={25 + 20 * i} cy="26" r="6" fill={[ochre, sage, forest][i]}/>)}
    <rect x="100" y="12" width="510" height="28" rx="9" fill={pale}/>
    <Label x={350} y={32} size={18} color={muted}>example.com</Label>
    <rect x="30" y="80" width={400 * phase(content, 0, 0.28)} height="16" rx="8" fill={forest}/>
    <rect x="30" y="122" width={245 * phase(content, 0.2, 0.35)} height="195" rx="12" fill={sage} opacity="0.28"/>
    {content > 0.4 && <path d="M48 290 L110 200 L166 259 L214 215 L255 290" fill="none" stroke={sage} strokeWidth="6" opacity={phase(content, 0.4, 0.25)}/>}
    {[0, 1, 2, 3].map(i => <rect key={i} x="305" y={132 + i * 42} width={(i === 3 ? 210 : 300) * phase(content, 0.48 + i * 0.1, 0.2)} height="11" rx="5" fill={i === 0 ? forest : border}/>)}
  </g>;

export const AnimatedInternetDiagram: React.FC<{scene: TimedScene}> = ({scene}) => {
  const {fps} = useVideoConfig();
  const time = useCurrentFrame() / fps;
  const step = internetSceneTitles.indexOf(scene.title);
  const at = (word: string, fallback: number) => wordTime(scene, word, fallback);
  const appear = (start: number, duration = 0.65) => phase(time, start, duration);
  const route = (start: number, end: number) => phase(time, start, end - start);

  const lookup = at('request', 2.2), dns = at('Domain Name System', 6.5), address = at('numerical IP address', 10.4);
  const split = at('broken down', 1.3), packets = at('called packets', 3.6), destination = at('destination address', 6.4), sequence = at('sequence number', 8.2);
  const mesh = at('mesh', 1.9), analyze = at('analyze', 4.7), path = at('path forward', 8.0), target = at('destination server', 9.3);
  const verify = at('verifies', 2), gather = at('gathers', 4.4), send = at('sent back', 6.5);
  const arrive = at('packets arrive', 2.7), reorder = at('sequence numbers', 4.9), assemble = at('reassemble', 6.7), display = at('original images', 8.3);
  const render = at('renders', 3.3), seamless = at('seamless', 5.5), cycle = at('cycle', 7.1), click = at('next click', 10.2);

  return <svg viewBox="0 0 920 860" width="100%" height="100%" role="img" aria-label={`Animated diagram for ${scene.title}`}>
    {step === 0 && <>
      <Reveal amount={appear(0)}><Browser x={160} y={45} w={600} h={180} address={'example.com'.slice(0, Math.ceil(11 * appear(0.15, 1.8)))}/></Reveal>
      <Route points={[[300, 235], [300, 320], [220, 320], [220, 410]]} amount={route(lookup, dns + 0.3)}/>
      <Reveal amount={appear(lookup + 0.4)}><Label x={390} y={302} size={27} color={terracotta}>DNS query</Label></Reveal>
      <Reveal amount={appear(dns - 0.5)}><Server x={100} y={425} w={240}/><Label x={220} y={625} size={30}>DNS server</Label></Reveal>
      <Route points={[[355, 490], [565, 490]]} amount={route(dns + 0.4, address + 0.5)} color={forest}/>
      <Reveal amount={appear(address - 0.2)}><rect x="580" y="425" width="270" height="115" rx="18" fill={pale} stroke={forest} strokeWidth="3"/>
        <Label x={715} y={466} size={25} color={muted}>IP address</Label><Label x={715} y={508} size={32} color={forest}>192.0.2.1</Label></Reveal>
      <Route points={[[715, 420], [715, 275], [650, 275], [650, 235]]} amount={route(address + 0.45, 12.3)} color={forest}/>
    </>}
    {step === 1 && <>
      <Reveal amount={appear(0)}><Label x={460} y={65} size={30}>Original data</Label><rect x="100" y="90" width="720" height="68" rx="15" fill={pale} stroke={forest} strokeWidth="3"/></Reveal>
      {[0, 1, 2].map(i => {
        const p = route(split + i * 0.22, packets + 0.7 + i * 0.22);
        const x = 120 + i * 245;
        const targetX = 65 + i * 270;
        return <g key={i}>
          <rect x={125 + i * 235} y="108" width="195" height="30" rx="8" fill={[forest, sage, ochre][i]} opacity={1 - 0.78 * p}/>
          {p > 0 && <g transform={`translate(${x + (targetX - x) * p} ${165 + 180 * p})`}>
            <rect width="220" height="225" rx="14" fill={paper} stroke={[forest, sage, forest][i]} strokeWidth="3"/>
            <g opacity={appear(packets + 0.1)}><rect width="220" height="53" rx="12" fill={pale}/><Label x={110} y={35} size={24} color={forest}>Packet {i + 1}</Label></g>
            <g opacity={appear(destination)}><Label x={110} y={90} size={21} color={muted}>Dest: server</Label></g>
            <g opacity={appear(sequence)}><rect x="18" y="108" width="184" height="42" rx="9" fill={ochre} opacity="0.65"/><Label x={110} y={137} size={22}>Seq: {i + 1}</Label></g>
            {[0, 1].map(j => <rect key={j} x="20" y={168 + 20 * j} width={j ? 120 : 180} height="8" rx="4" fill={sage} opacity={appear(packets)}/>)}
          </g>}
        </g>;
      })}
      <Reveal amount={appear(sequence + 0.4)}><Label x={460} y={690} size={28} color={muted}>Header identifies the destination and order.</Label></Reveal>
    </>}
    {step === 2 && <>
      <Reveal amount={appear(0)}><path d="M110 430 L330 225 H585 L810 430 M110 430 L330 625 H585 L810 430 M330 225 V625 M585 225 V625" fill="none" stroke={border} strokeWidth="5"/></Reveal>
      <Route points={[[110, 430], [330, 225], [585, 225], [810, 430]]} amount={route(analyze, target + 1)}/>
      <Reveal amount={appear(mesh)}><Router x={330} y={225} name="Router A" active/><Router x={585} y={225} name="Router B" active/><Router x={330} y={625} name="Router C"/><Router x={585} y={625} name="Router D"/></Reveal>
      <circle cx="110" cy="430" r="40" fill={pale} stroke={forest} strokeWidth="3"/><Label x={110} y={500} size={25}>Start</Label>
      <Reveal amount={appear(target - 0.5)}><Server x={755} y={398} w={90} rows={2}/><Label x={800} y={510} size={25}>Server</Label></Reveal>
        <Reveal amount={appear(path)}><rect x="230" y="730" width="460" height="58" rx="16" fill={pale}/><Label x={460} y={769} size={27} color={forest}>Selected route</Label></Reveal>
    </>}
    {step === 3 && <>
      <Reveal amount={appear(0)}><Packet x={55} y={320} number={1} w={170}/><Label x={140} y={520} size={27}>Request</Label></Reveal>
      <Route points={[[235, 390], [335, 390]]} amount={route(0.3, verify)}/>
      <rect x="350" y="210" width="230" height="330" rx="20" fill={pale} stroke={forest} strokeWidth="3"/>
      <Server x={377} y={260} w={176}/><Label x={465} y={570} size={28}>Web server</Label>
      <Reveal amount={appear(verify)}><circle cx="465" cy="460" r="33" fill={sage}/><path d="M450 460 L461 471 L483 446" stroke={paper} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></Reveal>
      <Reveal amount={appear(gather)}><File x={680} y={250} name="HTML"/></Reveal>
      <Reveal amount={appear(gather + 0.55)}><File x={730} y={365} name="IMG"/></Reveal>
      <Route points={[[590, 390], [665, 390]]} amount={route(gather, send)}/>
      <Route points={[[780, 545], [780, 685], [160, 685]]} amount={route(send, 9)}/>
      <Reveal amount={appear(send + 0.3)}><Label x={460} y={740} size={27} color={sage}>Files return to the device</Label></Reveal>
    </>}
    {step === 4 && <>
      <Label x={145} y={55} size={26} color={muted}>Incoming</Label>
      {[2, 1, 3].map((n, i) => {
        const p = route(reorder + (n - 1) * 0.18, assemble + 1.2 + (n - 1) * 0.18);
        const x = 55 + (340 + (n - 1) * 155 - 55) * p;
        const y = (90 + i * 175) + (125 - (90 + i * 175)) * p;
        return <g key={n} transform={`translate(${x} ${y})`}><Packet x={0} y={0} number={n} w={145}/></g>;
      })}
      <Route points={[[235, 340], [355, 340]]} amount={route(arrive, reorder)}/>
      <Reveal amount={appear(reorder)}><Label x={300} y={310} size={23} color={sage}>Sort</Label></Reveal>
      <Reveal amount={appear(display)}><WebPage x={330} y={490} w={535} h={300} content={route(display, 10.3)}/></Reveal>
      <Route points={[[550, 290], [550, 460]]} amount={route(assemble + 0.8, display + 0.4)}/>
    </>}
    {step === 5 && <>
      <WebPage x={90} y={70} w={740} h={415} content={route(render, seamless + 1.4)}/>
      <Reveal amount={appear(seamless)}><Label x={460} y={545} size={30}>Rendered page</Label></Reveal>
      <Reveal amount={appear(cycle)}><rect x="90" y="610" width="250" height="70" rx="16" fill={pale}/><Label x={215} y={654} size={27}>Request</Label>
        <rect x="490" y="610" width="320" height="70" rx="16" fill="#c2d0ad"/><Label x={650} y={654} size={27}>Response</Label></Reveal>
      <Route points={[[350, 645], [475, 645]]} amount={route(cycle, click)}/>
      <Route points={[[650, 690], [650, 760], [215, 760], [215, 690]]} amount={route(click, 11.7)} color={forest}/>
    </>}
  </svg>;
};

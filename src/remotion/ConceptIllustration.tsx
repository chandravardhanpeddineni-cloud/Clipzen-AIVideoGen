import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {TimedScene} from '../types';
import {parseIllustration, type ArtColor, type ArtObject, type ArtShape, type SymbolName} from '../visuals/spec';

const palette: Record<ArtColor, string> = {
  forest: '#204638', sage: '#77967a', terracotta: '#b45c3b', ochre: '#d5a44e',
  water: '#6595a0', paper: '#f4efe3', ink: '#384b40',
};
const {forest: F, sage: S, terracotta: T, ochre: O, water: W, paper: P, ink: I} = palette;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => {const p = clamp(n); return p * p * (3 - 2 * p);};

function Shape({shape}: {shape: ArtShape}) {
  const fill = palette[shape.color];
  if (shape.kind === 'rect') return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx="2" fill={fill}/>;
  if (shape.kind === 'ellipse') return <ellipse cx={shape.x} cy={shape.y} rx={shape.rx} ry={shape.ry} fill={fill}/>;
  const points = shape.points.map(p => p.join(',')).join(' ');
  return shape.kind === 'line' ? <polyline points={points} fill="none" stroke={fill} strokeWidth="3"/> :
    <polygon points={points} fill={fill} stroke={fill} strokeWidth="1.5"/>;
}

export function IllustrationSymbol({name, shapes, time}: {name: SymbolName; shapes?: ArtShape[]; time: number}) {
  const line = {fill: 'none', stroke: F, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const box = (x: number, y: number, w: number, h: number, fill = P, r = 5) =>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={F} strokeWidth="3"/>;
  const path = (d: string, fill: string, stroke = F) => <path d={d} fill={fill} stroke={stroke} strokeWidth="3" strokeLinejoin="round"/>;
  const circle = (x: number, y: number, r: number, fill: string, stroke = F) => <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth="3"/>;
  const symbols: Record<SymbolName, React.ReactNode> = {
    sun: <><g stroke={O} strokeWidth="5" strokeLinecap="round">{Array.from({length: 12}, (_, i) => <path key={i} d="M50 4V15" transform={`rotate(${i * 30} 50 50)`}/>)}</g>{circle(50, 50, 27, O, T)}<path d="M34 42Q40 32 53 32" {...line} stroke={P}/></>,
    cloud: path('M18 68C3 62 7 44 24 43C25 23 49 17 60 35C77 26 91 39 89 51C104 62 93 75 79 75H24Z', '#b7c9bf'),
    water: <>{path('M50 6C39 27 18 46 18 65A32 32 0 0 0 82 65C82 46 61 27 50 6Z', W)}<path d="M30 62Q29 75 43 79" {...line} stroke={P}/></>,
    rain: <>{path('M15 48C4 39 15 28 28 30C35 11 56 13 64 28C80 20 96 35 87 48Z', '#b7c9bf')}{[27, 50, 73].map(x => <path key={x} d={`M${x} 58l-8 17m14-8-8 17`} {...line} stroke={W} strokeWidth="5"/>)}</>,
    river: <>{path('M33 4Q77 23 45 40Q22 56 48 70L80 96H12Q4 78 28 57Q50 37 33 4Z', W)}<path d="M42 23Q54 31 41 42M30 66Q39 73 53 80" {...line} stroke={P}/></>,
    mountain: <>{path('M3 89L36 20L58 54L75 31L98 89Z', S)}{path('M23 47L36 20L51 44L39 39L32 48Z', P)}{path('M62 49L75 31L87 53L75 46Z', P)}</>,
    plant: <>{path('M47 86V36L53 36V86Z', F)}{path('M49 57Q18 61 13 33Q39 30 49 57Z', S)}{path('M51 43Q60 14 86 13Q83 40 51 43Z', S)}<path d="M49 84l-18 12m19-12 17 12m-18-12 1 15M9 84H91" {...line}/></>,
    leaf: <>{path('M12 82Q8 23 88 12Q93 76 12 82Z', S)}<path d="M12 88L78 24M34 66l-2-24m18 7 23 3" {...line}/></>,
    tree: <>{box(43, 52, 14, 42, T, 2)}{path('M19 67C3 56 15 39 26 37C17 19 38 9 49 18C65 3 82 23 77 36C96 41 96 62 81 68Z', S)}</>,
    earth: <>{circle(50, 50, 43, W)}{path('M24 20L42 15L46 28L33 39L40 51L30 60L17 50L10 35Z', S)}{path('M62 13L78 22L74 34L87 43L80 57L66 51L61 69L49 74L43 60L50 45L57 40Z', S)}</>,
    panel: <>{path('M20 17H91L76 70H5Z', W)}<g {...line} stroke={P} strokeWidth="2"><path d="M37 17L22 70M55 17L40 70M73 17L58 70M14 35H86M10 52H81"/></g><path d="M42 70L39 87M60 70L68 87M25 88H82" {...line}/></>,
    solarCell: <>
      {box(6, 13, 88, 74, F, 5)}
      <rect x="10" y="19" width="80" height="27" rx="2" fill={W}/>
      <rect x="10" y="51" width="80" height="30" rx="2" fill={S}/>
      <path d="M10 48H90" stroke={O} strokeWidth="4"/>
      <g stroke={P} strokeWidth="2" opacity=".7"><path d="M28 19V81M49 19V81M70 19V81"/></g>
      {[0, 1, 2].map(i => <g key={i} transform={`translate(${13 + ((time * 18 + i * 25) % 72)} ${33 + i * 2})`}>
        <circle r="4.5" fill={O} stroke={F} strokeWidth="1.5"/><path d="M-2 0H2" stroke={F} strokeWidth="1.5"/>
      </g>)}
      <path d="M18 10H82M18 90H82" {...line} strokeWidth="4"/>
    </>,
    inverter: <>
      {box(6, 13, 88, 74, P, 7)}
      <path d="M50 21V79" {...line} stroke={S}/>
      <path d="M14 45H43" {...line} stroke={T} strokeWidth="4"/>
      <path d={Array.from({length: 36}, (_, i) => `${i ? 'L' : 'M'}${55 + i} ${49 + 13 * Math.sin(i / 35 * Math.PI * 4 - time * 4)}`).join(' ')} {...line} stroke={W} strokeWidth="3"/>
      <text x="28" y="70" fill={T} fontSize="10" textAnchor="middle" fontWeight="700">DC</text>
      <text x="72" y="70" fill={W} fontSize="10" textAnchor="middle" fontWeight="700">AC</text>
    </>,
    battery: <>{box(17, 24, 67, 57, S, 7)}{box(84, 40, 8, 24, O, 2)}{path('M53 30L35 54H48L43 74L68 46H53Z', O)}</>,
    bulb: <>{path('M32 65C30 55 19 50 19 34A31 31 0 0 1 81 34C81 50 70 55 68 65Z', O)}{box(34, 65, 32, 15, S, 3)}<path d="M39 83Q50 94 61 83M43 65L40 39L50 48L60 39L57 65" {...line}/></>,
    plug: <>{box(28, 34, 45, 38, S)}<path d="M39 34V14M62 34V14M50 72Q50 94 79 94" {...line} strokeWidth="6"/></>,
    magnet: <>{path('M15 16H35V58Q35 77 50 77Q65 77 65 58V16H85V59A35 35 0 0 1 15 59Z', T)}{box(15, 16, 20, 19, P, 1)}{box(65, 16, 20, 19, W, 1)}</>,
    gear: <><g fill={S} stroke={F} strokeWidth="3">{Array.from({length: 8}, (_, i) => <rect key={i} x="43" y="3" width="14" height="25" rx="2" transform={`rotate(${i * 45} 50 50)`}/>)}<circle cx="50" cy="50" r="33"/><circle cx="50" cy="50" r="13" fill={P}/></g></>,
    factory: <>{path('M8 88V43L33 29V45L57 29V45L76 34V88Z', S)}{box(75, 13, 13, 75, T, 2)}{[18, 39, 60].map(x => box(x, 58, 12, 13, O, 1))}</>,
    house: <>{box(19, 42, 62, 46, S, 1)}{path('M7 44L50 10L93 44Z', T)}{box(42, 59, 17, 29, O, 1)}{box(25, 50, 13, 13, W, 1)}</>,
    wind: <g {...line} stroke={W} strokeWidth="5"><path d="M8 33H65Q85 33 78 18Q72 8 60 18M5 50H84Q99 50 94 64Q90 75 77 67M15 68H53Q68 68 64 81Q61 91 49 85"/></g>,
    thermometer: <>{path('M40 62V18A10 10 0 0 1 60 18V62A21 21 0 1 1 40 62Z', P)}<path d="M50 27V72" {...line} stroke={T} strokeWidth="8"/>{circle(50, 78, 10, T, T)}<path d="M64 25h12m-12 13h8m-8 13h12" {...line}/></>,
    cell: <>{path('M13 29Q33 5 62 17Q92 20 91 51Q95 81 65 87Q27 96 12 70Q0 49 13 29Z', '#b7c9bf')}{circle(49, 49, 16, T)}{[24, 72, 64].map((x, i) => circle(x, [43, 37, 72][i], 5, O))}</>,
    atom: <><g {...line} stroke={W}>{[0, 60, 120].map(a => <ellipse key={a} cx="50" cy="50" rx="40" ry="15" transform={`rotate(${a} 50 50)`}/>)}</g>{circle(50, 50, 9, T)}</>,
    molecule: <><g {...line} strokeWidth="6"><path d="M25 59L50 34L77 61"/></g>{circle(23, 62, 14, W)}{circle(50, 32, 18, T)}{circle(78, 63, 14, W)}</>,
    heart: <>{path('M50 88C40 76 8 58 8 32C8 7 37 5 50 26C63 5 92 7 92 32C92 58 60 76 50 88Z', T)}<path d="M17 47H34L42 32L53 61L62 43H84" {...line} stroke={P}/></>,
    lungs: <><path d="M50 9V44M50 36L30 52M50 36L70 52" {...line} strokeWidth="6"/>{path('M37 27Q12 33 8 68Q6 88 34 89L42 78V38Z', T)}{path('M63 27Q88 33 92 68Q94 88 66 89L58 78V38Z', T)}</>,
    brain: <>{path('M48 19C37 7 24 15 22 27C9 27 6 41 13 50C1 65 17 78 27 78C32 94 46 89 50 80C58 94 75 86 76 77C92 76 98 62 87 50C97 35 85 24 75 25C70 11 56 11 48 19Z', T)}<path d="M50 20V79M23 28Q40 29 37 42M15 51Q34 47 35 62M76 26Q59 27 62 43M87 51Q68 47 65 64" {...line}/></>,
    person: <>{circle(50, 24, 15, O)}{path('M22 86L28 53Q50 35 72 53L78 86Z', S)}</>,
    food: <>{path('M13 53Q18 88 50 89Q82 88 87 53Z', T)}<ellipse cx="50" cy="53" rx="37" ry="10" fill={O} stroke={F} strokeWidth="3"/><path d="M36 47Q21 24 45 16Q55 33 36 47Z" fill={S} stroke={F} strokeWidth="3"/></>,
    browser: <>{box(6, 13, 88, 70)}<path d="M6 31H94" {...line}/>{[17, 26, 35].map(x => circle(x, 22, 2, T))}{box(17, 41, 29, 31, W, 2)}<path d="M54 43h28m-28 12h24m-24 12h18" {...line}/></>,
    server: <>{[15, 38, 61].map(y => <g key={y}>{box(14, y, 72, 20, S, 3)}{circle(24, y + 10, 3, O)}<path d={`M37 ${y + 10}h38`} {...line}/></g>)}</>,
    packet: <>{box(12, 21, 76, 58, O)}{path('M12 21L50 50L88 21Z', P)}<path d="M12 79L39 43M88 79L61 43" {...line}/></>,
    router: <>{box(9, 48, 82, 32, S)}<path d="M22 48V19M78 48V19M25 64h10m12 0h10m12 0h10" {...line}/></>,
    document: <>{path('M22 8H62L81 27V91H22Z', P)}{path('M62 8V28H81Z', S)}<path d="M32 42H69M32 54H69M32 66H60M32 78H65" {...line}/></>,
    phone: <>{box(29, 5, 42, 90, S, 9)}{box(34, 16, 32, 64, P, 2)}{circle(50, 87, 3, O)}</>,
    globe: <>{circle(50, 50, 40, W)}<g {...line}><ellipse cx="50" cy="50" rx="19" ry="40"/><path d="M10 50H90M16 29Q50 40 84 29M16 71Q50 60 84 71"/></g></>,
    envelope: <>{box(8, 25, 84, 53, P)}<path d="M8 25L50 55L92 25M8 78L37 46M92 78L63 46" {...line}/></>,
    book: <>{path('M5 22Q28 13 49 27V83Q25 69 5 77Z', P)}{path('M51 27Q72 13 95 22V77Q72 69 51 83Z', S)}<path d="M14 34Q29 29 41 36M14 46Q29 41 41 48M59 36Q72 29 86 34" {...line}/></>,
    clock: <>{circle(50, 50, 40, P)}<path d="M50 22V50L69 62" {...line} strokeWidth="5"/>{circle(50, 50, 4, T)}</>,
    coins: <>{[65, 50, 35].map(y => <g key={y}>{path(`M15 ${y}v12a35 12 0 0 0 70 0v-12Z`, O)}<ellipse cx="50" cy={y} rx="35" ry="12" fill={O} stroke={F} strokeWidth="3"/></g>)}</>,
    bank: <>{path('M5 31L50 7L95 31Z', O)}{box(9, 32, 82, 8, P, 1)}{[19, 39, 59, 79].map(x => box(x, 40, 8, 36, S, 1))}{box(8, 76, 84, 12, P, 1)}</>,
    chart: <>{box(10, 12, 80, 76)}<path d="M22 73L40 52L53 60L78 30" {...line} stroke={T} strokeWidth="5"/><path d="M68 31L80 27L78 40" {...line} stroke={T}/></>,
    scale: <><path d="M50 15V83M25 85H75M12 34H88M23 34L10 61H36ZM77 34L64 61H90Z" {...line}/>{circle(50, 25, 6, O)}</>,
    waterTank: <>{box(15, 13, 70, 75, P)}{path('M18 48Q35 40 50 48T82 48V85H18Z', W)}<path d="M25 25H40M25 34H35" {...line}/></>,
    pipe: <>{path('M10 15H45V47Q45 55 56 55H90V82H53Q18 82 18 52V40H10Z', S)}<path d="M8 14H47M87 51V86" {...line} strokeWidth="5"/></>,
    custom: <>{shapes?.map((s, i) => <Shape key={i} shape={s}/>)}</>,
  };
  return <g strokeLinecap="round" strokeLinejoin="round">{symbols[name]}</g>;
}

function cueTime(scene: TimedScene, phrase: string | undefined, fallback: number, fps: number) {
  if (!phrase) return fallback;
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const words = scene.captions.flatMap(c => {
    const tokens = c.text.split(/\s+/);
    return tokens.map((word, i) => ({word: clean(word), time: (c.start + (c.end - c.start) * i / tokens.length) * fps}));
  });
  const target = phrase.split(/\s+/).map(clean).filter(Boolean);
  const index = words.findIndex((_, i) => target.every((word, j) => words[i + j]?.word === word));
  return index >= 0 ? words[index].time : fallback;
}

export function ConceptIllustration({scene}: {scene: TimedScene}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const art = parseIllustration(scene.illustration);
  if (!art) return null;
  const cues = art.cues.map((cue, i) => ({...cue, time: cueTime(scene, cue.at, i * scene.durationInFrames / Math.max(1, art.cues.length + 1), fps)}));
  const position = (object: ArtObject) => {
    let x = object.x, y = object.y;
    for (const cue of cues.filter(c => c.action === 'move' && c.target === object.id).sort((a, b) => a.time - b.time)) {
      const p = ease((frame - cue.time) / (fps * .9));
      x += ((cue.x ?? x) - x) * p; y += ((cue.y ?? y) - y) * p;
    }
    const size = Math.min(object.size * 9, x * 18, (100 - x) * 18, 380);
    const centerY = Math.max(size / 2 + 12, Math.min(840 - size / 2, y * 8.4 + 18));
    return {x: x * 9, y: centerY, size};
  };
  const placed = art.objects.map(o => ({...o, ...position(o)}));
  const transforms = cues.filter(c => c.action === 'transform');
  return <svg viewBox="0 0 900 900" width="100%" height="100%" role="img" aria-label={art.objects.map(o => o.label).join(', ')}>
    {cues.filter(c => c.action === 'connect' || c.action === 'flow').map((cue, i) => {
      const from = placed.find(o => o.id === cue.target), to = placed.find(o => o.id === cue.to);
      if (!from || !to || from.id === to.id) return null;
      const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1;
      const x1 = from.x + dx / length * from.size * .42, y1 = from.y + dy / length * from.size * .42;
      const x2 = to.x - dx / length * to.size * .42, y2 = to.y - dy / length * to.size * .42;
      const progress = ease((frame - cue.time) / (fps * .7));
      const duration = (cue.duration ?? 2.6) * fps;
      const elapsed = clamp((frame - cue.time) / duration);
      const bend = Math.min(48, length * .13) * (i % 2 ? -1 : 1);
      const cx = (x1 + x2) / 2 - dy / length * bend, cy = (y1 + y2) / 2 + dx / length * bend;
      const pathPoint = (t: number) => ({
        x: (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2,
        y: (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2,
      });
      const particles = Array.from({length: 4}, (_, index) => (elapsed * 1.45 + index / 4) % 1);
      return <g key={i} opacity={progress}>
        <path d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} fill="none" stroke={cue.action === 'flow' ? T : S} strokeWidth="5" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress}/>
        {cue.action === 'flow' && elapsed > 0 && elapsed < 1 && particles.map((travel, index) =>
          <g key={index} transform={`translate(${pathPoint(travel).x} ${pathPoint(travel).y})`}>
            <circle r={10 - index * .8} fill={O} stroke={T} strokeWidth="2"/>
            <circle r="3" fill={P}/>
          </g>)}

      </g>;
    })}
    {placed.map(object => {
      const incoming = transforms.find(c => c.to === object.id);
      const outgoing = transforms.find(c => c.target === object.id);
      const transition = (cue: typeof incoming) => cue ? ease((frame - cue.time) / (fps * (cue.duration ?? 1.2))) : 0;
      const inProgress = transition(incoming), outProgress = transition(outgoing);
      const destination = outgoing ? placed.find(o => o.id === outgoing.to) : undefined;
      const x = destination ? object.x + (destination.x - object.x) * outProgress : object.x;
      const y = destination ? object.y + (destination.y - object.y) * outProgress : object.y;
      const reveal = cues.find(c => c.action === 'reveal' && c.target === object.id);
      const age = Math.max(0, frame - (reveal?.time ?? 0));
      const opacity = reveal ? ease((frame - reveal.time) / (fps * .45)) : 1;
      const scale = reveal ? .86 + .14 * spring({frame: age, fps, config: {damping: 18}}) : 1;
      const highlight = cues.find(c => c.action === 'highlight' && c.target === object.id && frame >= c.time && frame < c.time + fps * 1.5);
      const ring = highlight ? Math.sin(clamp((frame - highlight.time) / (fps * 1.5)) * Math.PI) : 0;
      return <g key={object.id} opacity={opacity * (incoming ? inProgress : 1) * (outgoing ? 1 - outProgress : 1)}>
        {ring > 0 && <circle cx={object.x} cy={object.y} r={object.size * .53} fill="none" stroke={T} strokeWidth="5" opacity={ring}/>}
        <g transform={`translate(${x} ${y}) scale(${object.size / 100 * scale}) translate(-50 -50)`}>
          <IllustrationSymbol name={object.symbol} shapes={object.shapes} time={frame / fps}/>
        </g>
        <text x={x} y={Math.min(884, y + object.size / 2 + 32)} textAnchor="middle" fontFamily="Avenir Next, sans-serif" fontSize={Math.min(30, 350 / Math.max(8, object.label.length) * .95)} fontWeight="600" fill={F}>{object.label}</text>
      </g>;
    })}
  </svg>;
}

export const symbols = [
  'sun', 'cloud', 'water', 'rain', 'river', 'mountain', 'plant', 'leaf', 'tree', 'earth',
  'panel', 'solarCell', 'inverter', 'battery', 'bulb', 'plug', 'magnet', 'gear', 'factory', 'house', 'wind', 'thermometer',
  'cell', 'atom', 'molecule', 'heart', 'lungs', 'brain', 'person', 'food',
  'browser', 'server', 'packet', 'router', 'document', 'phone', 'globe', 'envelope',
  'book', 'clock', 'coins', 'bank', 'chart', 'scale', 'waterTank', 'pipe', 'custom',
] as const;
export type SymbolName = typeof symbols[number];
export type ArtColor = 'forest' | 'sage' | 'terracotta' | 'ochre' | 'water' | 'paper' | 'ink';
export type ArtShape =
  | {kind: 'rect'; x: number; y: number; w: number; h: number; color: ArtColor}
  | {kind: 'ellipse'; x: number; y: number; rx: number; ry: number; color: ArtColor}
  | {kind: 'polygon' | 'line'; points: [number, number][]; color: ArtColor};
export type ArtObject = {id: string; symbol: SymbolName; label: string; x: number; y: number; size: number; shapes?: ArtShape[]};
export type ArtCue = {action: 'reveal' | 'connect' | 'flow' | 'highlight' | 'move' | 'transform'; target: string; to?: string; x?: number; y?: number; at?: string; duration?: number};
export type Illustration = {objects: ArtObject[]; cues: ArtCue[]};

const colors: ArtColor[] = ['forest', 'sage', 'terracotta', 'ochre', 'water', 'paper', 'ink'];
const number = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const short = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
function shape(value: unknown): value is ArtShape {
  if (!record(value) || !colors.includes(value.color as ArtColor)) return false;
  if (value.kind === 'rect') return number(value.x, 0, 100) && number(value.y, 0, 100) && number(value.w, 0, 100) && number(value.h, 0, 100);
  if (value.kind === 'ellipse') return number(value.x, 0, 100) && number(value.y, 0, 100) && number(value.rx, 0, 50) && number(value.ry, 0, 50);
  return (value.kind === 'polygon' || value.kind === 'line') && Array.isArray(value.points) && value.points.length >= 2 && value.points.length <= 24 &&
    value.points.every(p => Array.isArray(p) && p.length === 2 && p.every(n => number(n, 0, 100)));
}
export function parseIllustration(value: unknown): Illustration | undefined {
  if (!record(value) || !Array.isArray(value.objects) || !Array.isArray(value.cues) || value.objects.length < 1 || value.objects.length > 7 || value.cues.length > 16) return;
  const objects: ArtObject[] = [];
  for (const o of value.objects) {
    if (!record(o) || !short(o.id, 32) || !symbols.includes(o.symbol as SymbolName) || !short(o.label, 30) ||
      !number(o.x, 8, 92) || !number(o.y, 8, 83) || !number(o.size, 12, 46) || objects.some(x => x.id === o.id)) return;
    if (o.symbol === 'custom' && (!Array.isArray(o.shapes) || !o.shapes.length || o.shapes.length > 20 || !o.shapes.every(shape))) return;
    objects.push({id: o.id, symbol: o.symbol as SymbolName, label: o.label, x: o.x, y: o.y, size: o.size,
      ...(o.symbol === 'custom' ? {shapes: o.shapes as ArtShape[]} : {})});
  }
  const ids = new Set(objects.map(o => o.id)), cues: ArtCue[] = [];
  for (const c of value.cues) {
    if (!record(c) || !['reveal', 'connect', 'flow', 'highlight', 'move', 'transform'].includes(String(c.action)) || !ids.has(String(c.target))) return;
    if ((c.action === 'connect' || c.action === 'flow' || c.action === 'transform') && !ids.has(String(c.to))) return;
    if (c.action === 'move' && (!number(c.x, 8, 92) || !number(c.y, 8, 83))) return;
    if (c.at !== undefined && !short(c.at, 80)) return;
    if (c.duration !== undefined && !number(c.duration, .3, 15)) return;
    cues.push({action: c.action as ArtCue['action'], target: String(c.target), ...(c.to ? {to: String(c.to)} : {}),
      ...(c.action === 'move' ? {x: c.x as number, y: c.y as number} : {}), ...(c.at ? {at: String(c.at)} : {}), ...(c.duration ? {duration: c.duration as number} : {})});
  }
  return {objects, cues};
}

export const illustrationPrompt = `
For EACH scene include illustration with objects and cues. Draw the actual subject being explained. Avoid generic icons, arrows, numbered cards and text-only diagrams. Show a physical change or relationship as the narration progresses. Use the following JSON structure.
illustration: {objects: [{id, symbol, label, x, y, size}], cues: [{action, target, to?, x?, y?, at?}]}.
Coordinates are percentages on a 100 by 100 artboard. x and y are object centers, size is the width/height percentage, 12 to 46. Keep objects and their labels separated with space below each object. Use 2 to 6 objects where useful. Labels are short and specific. Symbols: ${symbols.filter(s => s !== 'custom').join(', ')}.
For a subject absent from the list, use symbol custom with shapes, an array of up to 20 local 0–100 shapes. Each shape is {kind:'rect',x,y,w,h,color}, {kind:'ellipse',x,y,rx,ry,color}, or {kind:'polygon'|'line',points:[[x,y],...],color}. Colors are forest, sage, terracotta, ochre, water, paper, ink. Build a recognizable subject from several shapes.
Cues use target object id and action reveal, connect, flow, highlight, move or transform. Connect and flow require to as the destination object id. Move requires destination x and y. Transform requires to as the next object id and animates the source into the destination, useful for changes of state. Flow shows moving particles along a real path. Optional duration is seconds, from 0.3 to 15. at is a short exact phrase from the narration that triggers the action. Sequence cues at the words that explain the change. Prefer moving or transforming the subject when appropriate. Return valid JSON only.`;

const keywordSymbols: [RegExp, SymbolName][] = [
  [/\b(solar panels?|photovoltaic panels?|panels?)\b/i, 'panel'], [/\b(sunlight|sun|solar rays?)\b/i, 'sun'],
  [/\b(rain|rainfall|precipitation)\b/i, 'rain'], [/\b(clouds?|condensation)\b/i, 'cloud'],
  [/\b(rivers?|streams?)\b/i, 'river'], [/\b(water|vapor|vapour|ocean|ice|liquid)\b/i, 'water'],
  [/\b(leaves|leaf|chlorophyll)\b/i, 'leaf'], [/\b(plants?|seedlings?|roots?)\b/i, 'plant'],
  [/\b(trees?|forest)\b/i, 'tree'], [/\b(wind|airflow)\b/i, 'wind'], [/\b(mountains?|hills?)\b/i, 'mountain'],
  [/\b(batteries|battery|storage cell)\b/i, 'battery'], [/\b(light bulb|bulb|lamp)\b/i, 'bulb'],
  [/\b(plug|socket)\b/i, 'plug'], [/\b(magnets?|magnetic field)\b/i, 'magnet'], [/\b(gears?|cog)\b/i, 'gear'],
  [/\b(factory|factories)\b/i, 'factory'], [/\b(house|home|building)\b/i, 'house'],
  [/\b(temperature|thermometer|heat)\b/i, 'thermometer'], [/\b(cells?|cell membrane)\b/i, 'cell'],
  [/\b(atoms?|electrons?|protons?)\b/i, 'atom'], [/\b(molecules?|molecular)\b/i, 'molecule'],
  [/\b(heart|heartbeat)\b/i, 'heart'], [/\b(lungs?|breathing|respiration)\b/i, 'lungs'],
  [/\b(brain|neurons?)\b/i, 'brain'], [/\b(people|person|human|user)\b/i, 'person'],
  [/\b(food|nutrition|meal)\b/i, 'food'], [/\b(browser|web page|website)\b/i, 'browser'],
  [/\b(servers?)\b/i, 'server'], [/\b(packets?)\b/i, 'packet'], [/\b(routers?)\b/i, 'router'],
  [/\b(documents?|files?|data)\b/i, 'document'], [/\b(phone|mobile)\b/i, 'phone'],
  [/\b(globe|internet|network)\b/i, 'globe'], [/\b(email|message|envelope)\b/i, 'envelope'],
  [/\b(books?|reading)\b/i, 'book'], [/\b(time|clock)\b/i, 'clock'],
  [/\b(coins?|money|interest|savings)\b/i, 'coins'], [/\b(bank|banking)\b/i, 'bank'],
  [/\b(graph|chart|growth)\b/i, 'chart'], [/\b(balance|scale)\b/i, 'scale'],
  [/\b(tank|reservoir)\b/i, 'waterTank'], [/\b(pipe|pipes)\b/i, 'pipe'],
];

// Older saved plans have labels only. Use recognizable subjects when available.
export function legacyIllustration(scene: {title: string; narration: string; labels: string[]; visual: string}): Illustration | undefined {
  const matches: {symbol: SymbolName; label: string}[] = [];
  function add(symbol: SymbolName, label: string) {
    if (!matches.some(m => m.symbol === symbol)) matches.push({symbol, label: label.slice(0, 30)});
  }
  for (const label of scene.labels) {
    const match = keywordSymbols.find(([pattern]) => pattern.test(label));
    if (match) add(match[1], label);
  }
  if (matches.length < 2) {
    const context = scene.title + '. ' + scene.narration;
    for (const [pattern, symbol] of keywordSymbols) {
      const match = context.match(pattern);
      if (match) add(symbol, match[0].replace(/^./, c => c.toUpperCase()));
      if (matches.length >= 3) break;
    }
  }
  if (!matches.length) return;
  const chosen = matches.slice(0, 3);
  const positions = chosen.length === 1 ? [50] : chosen.length === 2 ? [27, 73] : [18, 50, 82];
  return {objects: chosen.map((m, i) => ({...m, id: 'subject' + i, x: positions[i], y: 43, size: chosen.length === 1 ? 42 : chosen.length === 2 ? 34 : 25})),
    cues: chosen.flatMap((_, i): ArtCue[] => [{action: 'reveal', target: 'subject' + i}, {action: 'highlight', target: 'subject' + i}])};
}

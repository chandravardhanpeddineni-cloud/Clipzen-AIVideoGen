import React from 'react';

export const ink = '#204638';
export const muted = '#536353';
export const forest = '#204638';
export const sage = '#537961';
export const terracotta = '#c46240';
export const ochre = '#dbad54';
export const pale = '#e8dfcd';
export const border = '#d8ccb5';
export const paper = '#fffaf0';

export const Label: React.FC<{x: number; y: number; children: React.ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number}> = ({x, y, children, size = 27, color = ink, anchor = 'middle', weight = 600}) =>
  <text x={x} y={y} textAnchor={anchor} fontSize={size === 17 ? size : Math.max(size, 27)} fontWeight={weight} fill={color}>{children}</text>;

export const Arrow: React.FC<{d: string; dashed?: boolean}> = ({d, dashed}) =>
  <path d={d} fill="none" stroke={forest} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? '9 9' : undefined} markerEnd="url(#internet-arrow)"/>;

export const Browser: React.FC<{x: number; y: number; w: number; h: number; page?: boolean; address?: string}> = ({x, y, w, h, page, address = 'example.com'}) =>
  <g transform={`translate(${x} ${y})`}>
    <rect x="5" y="7" width={w} height={h} rx="16" fill={border}/>
    <rect width={w} height={h} rx="16" fill={paper} stroke={border} strokeWidth="3"/>
    <path d={`M0 48 H${w}`} stroke={border} strokeWidth="3"/>
    {[0, 1, 2].map(i => <circle key={i} cx={22 + i * 17} cy="24" r="5" fill={i === 0 ? forest : border}/>)}
    <rect x="82" y="11" width={w - 98} height="26" rx="8" fill={pale}/>
    <Label x={(w + 66) / 2} y={30} size={17} color={muted} weight={500}>{address}</Label>
    {page ? <>
      <rect x="22" y="70" width={w * 0.4} height={h - 94} rx="8" fill={pale}/>
      <path d={`M35 ${h - 38} l${w * 0.12} -${h * 0.26} l${w * 0.1} ${h * 0.18} l${w * 0.08} -${h * 0.11}`} fill="none" stroke={forest} strokeWidth="4" strokeLinejoin="round"/>
      {[0, 1, 2, 3].map(i => <rect key={i} x={w * 0.49} y={77 + i * 24} width={w * (i === 3 ? 0.3 : 0.42)} height="8" rx="4" fill={i === 0 ? forest : border}/>)}
    </> : <>
      <rect x="22" y="70" width={w - 44} height={h - 91} rx="9" fill={pale}/>
      <Label x={w / 2} y={h / 2 + 35} size={23} color={forest}>Browser</Label>
    </>}
  </g>;

export const Server: React.FC<{x: number; y: number; w?: number; rows?: number}> = ({x, y, w = 180, rows = 3}) =>
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0 l16 -13 H${w + 16} l-16 13 Z`} fill="#809774" stroke={forest} strokeWidth="2"/>
    <path d={`M${w} 0 l16 -13 v${rows * 47 - 8} l-16 13 Z`} fill={sage} stroke={forest} strokeWidth="2"/>
    {Array.from({length: rows}, (_, i) => <g key={i} transform={`translate(0 ${i * 47})`}>
      <rect width={w} height="39" rx="7" fill="#c2d0ad" stroke={forest} strokeWidth="2"/>
      <circle cx="18" cy="19.5" r="5" fill={terracotta}/>
      <path d={`M38 19.5 H${w - 15}`} stroke={forest} strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
    </g>)}
  </g>;

export const Packet: React.FC<{x: number; y: number; number: number; w?: number}> = ({x, y, number, w = 180}) =>
  <g transform={`translate(${x} ${y})`}>
    <rect x="4" y="5" width={w} height="142" rx="12" fill={border}/>
    <rect width={w} height="142" rx="12" fill={paper} stroke={forest} strokeWidth="2.5"/>
    <path d={`M0 42 H${w}`} stroke={forest} strokeWidth="2"/>
    <path d={`M12 1 H${w - 12} Q${w - 1} 1 ${w - 1} 12 V41 H1 V12 Q1 1 12 1`} fill={pale}/>
    <Label x={w / 2} y={29} size={21} color={forest}>Header {number}</Label>
    {[0, 1, 2].map(i => <rect key={i} x="18" y={61 + i * 23} width={(w - 36) * (i === 2 ? 0.65 : 1)} height="8" rx="4" fill={border}/>)}
  </g>;

export const Router: React.FC<{x: number; y: number; name: string; active?: boolean}> = ({x, y, name, active}) =>
  <g transform={`translate(${x} ${y})`}>
    <rect x="-50" y="-23" width="108" height="54" rx="13" fill={border}/>
    <rect x="-54" y="-27" width="108" height="54" rx="13" fill={active ? '#c2d0ad' : paper} stroke={active ? forest : border} strokeWidth="3"/>
    <path d="M-32 0 H30 M-22 -10 L-32 0 L-22 10 M20 -10 L30 0 L20 10" stroke={active ? forest : muted} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <Label x={0} y={59} size={23} color={muted}>{name}</Label>
  </g>;

export const File: React.FC<{x: number; y: number; name: string}> = ({x, y, name}) =>
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0 H76 L104 28 V112 H0 Z" fill={pale} stroke={forest} strokeWidth="3" strokeLinejoin="round"/>
    <path d="M76 0 V28 H104" fill="none" stroke={forest} strokeWidth="3"/>
    <Label x={52} y={76} size={21} color={forest}>{name}</Label>
  </g>;


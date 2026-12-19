'use client';

import {IllustrationSymbol} from '../remotion/ConceptIllustration';
import {legacyIllustration, parseIllustration} from '../visuals/spec';
import type {Scene} from '../types';

export function StoryboardArt({scene}: {scene: Scene}) {
  const art = parseIllustration(scene.illustration) ?? legacyIllustration(scene);
  if (!art) return <p className="field-description">Visual plan · {scene.labels.join(' · ')}</p>;
  return <div className="storyboard-art">
    <svg viewBox="0 0 900 600" role="img" aria-label={art.objects.map(o => o.label).join(', ')}>
      {art.cues.filter(c => c.action === 'connect' || c.action === 'flow').map((cue, i) => {
        const a = art.objects.find(o => o.id === cue.target), b = art.objects.find(o => o.id === cue.to);
        return a && b ? <path key={i} d={'M' + a.x * 9 + ' ' + a.y * 5.4 + 'L' + b.x * 9 + ' ' + b.y * 5.4} stroke="#b45c3b" strokeWidth="4" fill="none"/> : null;
      })}
      {art.objects.map(object => <g key={object.id}>
        <g transform={`translate(${object.x * 9} ${object.y * 5.4}) scale(${object.size * .065}) translate(-50 -50)`}>
          <IllustrationSymbol name={object.symbol} shapes={object.shapes} time={0}/>
        </g>
        <text x={object.x * 9} y={Math.min(590, object.y * 5.4 + object.size * 3.25 + 25)} textAnchor="middle" fill="#204638" fontSize="24" fontWeight="600">{object.label}</text>
      </g>)}
    </svg>
  </div>;
}

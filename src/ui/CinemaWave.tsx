export function CinemaWave() {
  const lines = Array.from({length: 37}, (_, row) => {
    const points = Array.from({length: 95}, (_, col) => {
      const x = col / 94;
      const y = row / 36;
      const ridge = Math.sin(x * Math.PI * 2.35 - y * 2.4) * Math.sin(x * Math.PI);
      const px = 28 + x * 474 + y * 52;
      const py = 88 + y * 157 - ridge * (49 + 13 * Math.sin(y * Math.PI));
      return (col ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1);
    });
    return points.join(' ');
  });
  return <svg className="cinema-wave" viewBox="0 0 580 320" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="wave-ink" x1="20" y1="180" x2="555" y2="100" gradientUnits="userSpaceOnUse"><stop stopColor="#4A8C76" stopOpacity=".12"/><stop offset=".38" stopColor="#A7EBCB"/><stop offset=".72" stopColor="#79D7B2"/><stop offset="1" stopColor="#A7EBCB" stopOpacity=".2"/></linearGradient>
      <pattern id="wave-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="#8EC9B2" strokeOpacity=".11"/></pattern>
    </defs>
    <rect x="0" y="0" width="580" height="320" fill="url(#wave-grid)"/>
    <g className="wave-lines" stroke="url(#wave-ink)" strokeWidth="1.2">{lines.map((d, i) => <path key={i} d={d} opacity={0.45 + i / 80}/>)}</g>
    <circle cx="397" cy="83" r="3" fill="#A7EBCB"/>
    <path d="M397 83v-20h35" stroke="#A7EBCB" strokeOpacity=".65"/>
  </svg>;
}

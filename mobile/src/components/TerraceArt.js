import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const PALETTES = {
  teal: { shades: ['#014D5A', '#015C6B', '#066B78', '#0998A3', '#0A8892', '#04707C'], bg: '#013E49', edge: '#A0CD99', dark: '#012A32' },
  berry: { shades: ['#A8294A', '#B93356', '#D14063', '#C23A5B', '#DB5A7A', '#B52E50'], bg: '#8F2140', edge: '#EDAFBA', dark: '#4A0F22' },
  green: { shades: ['#1B6B38', '#268144', '#2E8F4F', '#238040', '#34995A', '#2A8A4B'], bg: '#165A2F', edge: '#A0CD99', dark: '#0B2E18' },
};

const rand = (n) => {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

function wave(y, i, seed, offset = 0) {
  const a1 = 10 + rand(i + seed) * 22;
  const a2 = 4 + rand(i * 3 + seed) * 10;
  const l1 = 70 + rand(i * 7 + seed) * 90;
  const l2 = 25 + rand(i * 11 + seed) * 30;
  const p1 = rand(i * 13 + seed) * 6.28;
  const tilt = (rand(i * 17 + seed) - 0.5) * 60;
  let d = '';
  for (let x = -20; x <= 420; x += 16) {
    const yy = y + offset + a1 * Math.sin(x / l1 + p1) + a2 * Math.sin(x / l2 + p1 * 2) + (tilt * x) / 400;
    d += `${x === -20 ? 'M' : 'L'}${x.toFixed(1)},${yy.toFixed(1)} `;
  }
  return d;
}

/** Drawn "rice terrace" landscape in forest greens (no image files). Fills its parent. */
export default function TerraceArt({ seed = 1, bands = 13, shade = 0.3, palette = 'teal' }) {
  const P = PALETTES[palette] || PALETTES.teal;
  const SHADES = P.shades;
  const shapes = useMemo(() => {
    const step = 860 / bands;
    return Array.from({ length: bands }, (_, i) => {
      const y = -40 + i * step;
      const top = wave(y, i, seed);
      return {
        fill: `${top} L420,900 L-20,900 Z`,
        color: SHADES[(i + seed) % SHADES.length],
        edge: top,
        lines: [wave(y, i, seed, step * 0.33), wave(y, i, seed, step * 0.66)],
      };
    });
  }, [seed, bands, palette]);

  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`shade${seed}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={P.dark} stopOpacity={shade} />
          <Stop offset="0.45" stopColor={P.dark} stopOpacity={0} />
          <Stop offset="1" stopColor={P.dark} stopOpacity={shade + 0.1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="400" height="800" fill={P.bg} />
      {shapes.map((s, i) => <Path key={`b${i}`} d={s.fill} fill={s.color} />)}
      {shapes.map((s, i) => <Path key={`e${i}`} d={s.edge} stroke={P.edge} strokeOpacity={0.4} strokeWidth={2.2} fill="none" />)}
      {shapes.map((s, i) => s.lines.map((l, j) => (
        <Path key={`l${i}-${j}`} d={l} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={1.4} fill="none" />
      )))}
      <Rect x="0" y="0" width="400" height="800" fill={`url(#shade${seed})`} />
    </Svg>
  );
}

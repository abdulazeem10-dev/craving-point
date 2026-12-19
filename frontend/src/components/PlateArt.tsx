import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import type { CategoryId, KnownCategory } from '../data/menu';
import { colors } from '../theme';

/* Drawn food pictures, one per category, used until real photos are added. */

const GREEN = '#4E9F3D';
const YELLOW = '#F2C94C';

function Plate({ rx = 68 }: { rx?: number }) {
  return (
    <G>
      <Ellipse cx="80" cy="101" rx={rx - 4} ry="9" fill="#000" opacity="0.07" />
      <Ellipse cx="80" cy="92" rx={rx} ry="17" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1.5" />
      <Ellipse cx="80" cy="92" rx={rx - 6} ry="14.5" fill="none" stroke={colors.red} strokeWidth="1.2" opacity="0.35" />
      <Ellipse cx="80" cy="92" rx={rx - 18} ry="11" fill="#F4F4F4" />
    </G>
  );
}

/** Little garnish bits: [x, y, colour, rotation] */
function Bits({ bits }: { bits: [number, number, string, number][] }) {
  return (
    <G>
      {bits.map(([x, y, c, r], i) => (
        <Rect key={i} x={x} y={y} width="5" height="2.6" rx="1.3" fill={c} transform={`rotate(${r} ${x + 2.5} ${y + 1.3})`} />
      ))}
    </G>
  );
}

function Rice() {
  return (
    <G>
      <Plate />
      <Path d="M32 93 C 40 70, 56 44, 80 40 C 104 44, 120 70, 128 93 Z" fill="#F5E6C8" />
      <Path d="M80 40 C 104 44, 120 70, 128 93 L 98 93 C 100 72, 94 52, 80 40 Z" fill="#E9D3A6" opacity="0.8" />
      {[
        [58, 70], [70, 58], [86, 62], [96, 76], [66, 82], [80, 78], [104, 86], [52, 86], [76, 50], [90, 88],
      ].map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.2" fill="#FFFFFF" opacity="0.9" />
      ))}
      <Bits
        bits={[
          [62, 64, GREEN, -20], [84, 54, GREEN, 30], [92, 70, colors.red, 10], [72, 74, YELLOW, -10],
          [56, 80, colors.red, 25], [100, 80, GREEN, -35], [78, 86, YELLOW, 15], [68, 52, colors.red, 40],
        ]}
      />
    </G>
  );
}

function Noodles() {
  const strand = '#D3A45C';
  return (
    <G>
      <Plate />
      <Path d="M34 93 C 42 66, 60 50, 80 48 C 100 50, 118 66, 126 93 Z" fill="#EBCB90" />
      {[
        'M40 88 q 6 -7 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 8 -2',
        'M46 78 q 6 -7 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 10 0',
        'M54 68 q 6 -7 12 0 t 12 0 t 12 0 t 12 0 t 6 2',
        'M64 58 q 6 -6 10 0 t 10 0 t 10 0 t 6 0',
      ].map((d, i) => (
        <Path key={i} d={d} stroke={strand} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      ))}
      <Bits bits={[[60, 72, GREEN, 20], [90, 62, colors.red, -25], [100, 80, GREEN, 30], [74, 84, colors.red, 10], [82, 70, YELLOW, -15]]} />
      <Line x1="104" y1="24" x2="88" y2="66" stroke="#8B5E3C" strokeWidth="3.2" strokeLinecap="round" />
      <Line x1="116" y1="28" x2="94" y2="68" stroke="#8B5E3C" strokeWidth="3.2" strokeLinecap="round" />
    </G>
  );
}

function Soup() {
  return (
    <G>
      <Plate rx={60} />
      {[64, 80, 96].map((x, i) => (
        <Path
          key={x}
          d={`M${x} ${44 - (i % 2) * 4} q -6 -7 0 -14 t 0 -14`}
          stroke="#BDBDBD"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          opacity="0.75"
        />
      ))}
      <Path d="M30 58 L130 58 C 128 86, 108 100, 80 100 C 52 100, 32 86, 30 58 Z" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1.5" />
      <Path d="M31.2 66 L128.8 66 C 128.5 68, 128.1 70, 127.6 72 L32.4 72 C 31.9 70, 31.5 68, 31.2 66 Z" fill={colors.red} />
      <Ellipse cx="80" cy="58" rx="50" ry="9" fill="#B8452E" />
      <Ellipse cx="80" cy="57" rx="44" ry="6.5" fill="#C9583D" />
      <Bits bits={[[60, 55, GREEN, 20], [78, 53, GREEN, -30], [96, 57, GREEN, 15], [70, 58, YELLOW, 0], [88, 55, '#FFFFFF', 40]]} />
    </G>
  );
}

function Kepsa() {
  return (
    <G>
      <Plate rx={74} />
      <Path d="M20 93 C 32 70, 56 60, 80 60 C 104 60, 128 70, 140 93 Z" fill="#F0C46A" />
      <Path d="M24 93 C 36 76, 58 68, 80 68 C 102 68, 124 76, 136 93 Z" fill="#F7DCA0" opacity="0.6" />
      {[[42, 84], [56, 76], [110, 80], [122, 88], [98, 86], [64, 88]].map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx="2.6" ry="1.6" fill={i % 2 ? '#7A3E1D' : '#FFF6E2'} />
      ))}
      {/* Chicken piece with bone */}
      <Line x1="98" y1="52" x2="114" y2="36" stroke="#F3E9DA" strokeWidth="6" strokeLinecap="round" />
      <Circle cx="116" cy="33" r="4" fill="#F3E9DA" />
      <Circle cx="112" cy="31" r="3.4" fill="#F3E9DA" />
      <Path d="M56 72 C 52 54, 72 42, 90 46 C 106 50, 106 68, 92 72 C 80 76, 60 78, 56 72 Z" fill="#B5522F" />
      <Path d="M62 66 C 64 56, 76 50, 88 52" stroke="#D9774A" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <Bits bits={[[70, 70, GREEN, -20], [86, 64, GREEN, 25], [48, 82, GREEN, 10], [112, 74, GREEN, -30]]} />
    </G>
  );
}

function Drink() {
  return (
    <G>
      <Ellipse cx="80" cy="110" rx="40" ry="6" fill="#000" opacity="0.07" />
      {/* straw */}
      <Line x1="96" y1="8" x2="86" y2="70" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <Line x1="96" y1="8" x2="86" y2="70" stroke={colors.red} strokeWidth="6" strokeDasharray="6 6" />
      <Path d="M50 26 L110 26 L102 102 C 101.5 106, 98 109, 94 109 L66 109 C 62 109, 58.5 106, 58 102 Z" fill="#F7F7F7" stroke="#D0D0D0" strokeWidth="1.5" />
      <Path d="M52 42 L108 42 L101.6 101 C 101 104, 98.5 106, 95 106 L65 106 C 61.5 106, 59 104, 58.4 101 Z" fill={colors.red} />
      <Path d="M52 42 L64 42 L69 106 L65 106 C 61.5 106, 59 104, 58.4 101 Z" fill="#FFFFFF" opacity="0.18" />
      <Rect x="64" y="46" width="14" height="14" rx="3" fill="#FFFFFF" opacity="0.55" transform="rotate(-12 71 53)" />
      <Rect x="82" y="50" width="14" height="14" rx="3" fill="#FFFFFF" opacity="0.45" transform="rotate(10 89 57)" />
      {[[72, 80, 2], [88, 90, 1.6], [80, 70, 1.4], [92, 76, 2.2], [70, 94, 1.5]].map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" opacity="0.6" />
      ))}
      {/* lemon on the rim */}
      <Circle cx="108" cy="28" r="11" fill={YELLOW} stroke="#E0B92E" strokeWidth="1.5" />
      <Circle cx="108" cy="28" r="7" fill="none" stroke="#FFF3B8" strokeWidth="1.2" />
    </G>
  );
}

/** Deep bowl of chilli gravy with chicken pieces and green chilli. */
function Gravy() {
  return (
    <G>
      <Plate rx={60} />
      <Path d="M32 62 L128 62 C 126 88, 106 100, 80 100 C 54 100, 34 88, 32 62 Z" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1.5" />
      <Path d="M33.2 70 L126.8 70 C 126.4 72, 125.9 74, 125.3 76 L34.7 76 C 34.1 74, 33.6 72, 33.2 70 Z" fill={colors.red} />
      <Ellipse cx="80" cy="62" rx="48" ry="9" fill="#7E2416" />
      <Ellipse cx="80" cy="61" rx="43" ry="7" fill="#A3361F" />
      {[[60, 59, -15], [76, 56, 10], [93, 58, -8], [70, 63, 20], [87, 63, -20], [104, 61, 12]].map(([x, y, r], i) => (
        <Rect key={i} x={x - 6} y={y - 3.5} width="12" height="7" rx="3.5" fill="#C9763F" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {/* green chilli slices */}
      <Path d="M54 55 q 8 -4 14 1" stroke={GREEN} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Path d="M92 53 q 7 -3 12 2" stroke={GREEN} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Bits bits={[[80, 60, GREEN, 30], [66, 57, '#F3E9DA', -10], [100, 56, '#F3E9DA', 20]]} />
    </G>
  );
}

/** A zig-zag strand of crispy fried noodles, `teeth` peaks long. */
const zig = (x: number, y: number, teeth: number) => `M${x} ${y}${' l5 -7 l5 7'.repeat(teeth)}`;

/** Nest of crispy fried noodles with sweet and sour sauce on top. */
function Chopsuey() {
  return (
    <G>
      <Plate />
      <Path d="M30 93 C 36 74, 56 62, 80 60 C 104 62, 124 74, 130 93 Z" fill="#EFC27A" />
      {[zig(36, 89, 9), zig(44, 81, 7), zig(54, 73, 5)].map((d, i) => (
        <Path key={i} d={d} stroke="#C98A3A" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <Path d="M52 71 C 56 58, 70 51, 82 52 C 97 53, 108 60, 108 69 C 98 77, 63 79, 52 71 Z" fill="#C8432A" />
      <Path d="M60 65 C 65 58, 76 55, 86 56" stroke="#E0674C" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <Bits bits={[[64, 63, GREEN, -20], [78, 59, YELLOW, 15], [92, 63, GREEN, 30], [84, 69, '#F3E9DA', -10], [70, 69, YELLOW, 25], [99, 66, GREEN, -15]]} />
    </G>
  );
}

/** Three golden rolls with a bowl of chilli dip. */
function SpringRoll() {
  const roll = (x: number, y: number) => (
    <G key={`${x}-${y}`} transform={`rotate(-12 ${x} ${y})`}>
      <Rect x={x - 30} y={y - 7} width="60" height="14" rx="7" fill="#E5A34A" stroke="#C98436" strokeWidth="1.2" />
      <Path d={`M${x - 16} ${y - 7} l-5 14 M${x - 2} ${y - 7} l-5 14 M${x + 12} ${y - 7} l-5 14`} stroke="#C98436" strokeWidth="1.2" opacity="0.6" />
      <Rect x={x - 25} y={y - 5} width="42" height="3" rx="1.5" fill="#F6D08E" opacity="0.8" />
    </G>
  );
  return (
    <G>
      <Plate />
      {[roll(64, 84), roll(74, 73), roll(68, 62)]}
      <Path d="M104 75 L132 75 L129 87 C 128.5 89, 126.5 90.5, 124 90.5 L112 90.5 C 109.5 90.5, 107.5 89, 107 87 Z" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1.2" />
      <Ellipse cx="118" cy="75" rx="14" ry="4" fill="#B8341F" />
      <Bits bits={[[56, 92, GREEN, 15], [94, 89, GREEN, -25]]} />
    </G>
  );
}

function Water() {
  return (
    <G>
      <Ellipse cx="80" cy="111" rx="26" ry="5" fill="#000" opacity="0.07" />
      <Rect x="71" y="5" width="18" height="11" rx="2.5" fill="#2F7FD1" />
      <Line x1="74" y1="8" x2="74" y2="13" stroke="#5B9DE0" strokeWidth="1.2" />
      <Line x1="79" y1="8" x2="79" y2="13" stroke="#5B9DE0" strokeWidth="1.2" />
      <Line x1="84" y1="8" x2="84" y2="13" stroke="#5B9DE0" strokeWidth="1.2" />
      <Path d="M73 16 L87 16 L87 21 C 87 26, 99 29, 100 40 L60 40 C 61 29, 73 26, 73 21 Z" fill="#E8F3FD" stroke="#B9D6EE" strokeWidth="1.2" />
      <Rect x="60" y="38" width="40" height="70" rx="8" fill="#E8F3FD" stroke="#B9D6EE" strokeWidth="1.2" />
      <Rect x="61.5" y="48" width="37" height="58.5" rx="6.5" fill="#CFE5FA" />
      <Line x1="61" y1="46" x2="99" y2="46" stroke="#B9D6EE" strokeWidth="1.2" />
      <Line x1="61" y1="96" x2="99" y2="96" stroke="#B9D6EE" strokeWidth="1.2" />
      <Rect x="60" y="62" width="40" height="22" fill={colors.red} />
      <Rect x="67" y="69" width="26" height="3.2" rx="1.6" fill="#FFFFFF" opacity="0.95" />
      <Rect x="71" y="75.5" width="18" height="2.6" rx="1.3" fill="#FFFFFF" opacity="0.6" />
      <Rect x="64.5" y="42" width="4" height="58" rx="2" fill="#FFFFFF" opacity="0.55" />
    </G>
  );
}

const ART: Partial<Record<KnownCategory, () => React.JSX.Element>> = {
  rice: Rice,
  noodles: Noodles,
  soup: Soup,
  dishes: Gravy,
  chopsuey: Chopsuey,
  springroll: SpringRoll,
  kepsa: Kepsa,
  drinks: Drink,
  extras: Gravy,
  water: Water,
};

/** Sections made in the app have no drawing of their own: they borrow the one of Dishes. */
const artOf = (category: CategoryId): KnownCategory => (category in ART ? (category as KnownCategory) : 'dishes');

export function PlateArt({ category, width = 160 }: { category: CategoryId; width?: number }) {
  const Art = ART[artOf(category)] ?? Gravy;
  return (
    <Svg width={width} height={(width * 120) / 160} viewBox="0 0 160 120">
      <Art />
    </Svg>
  );
}

/* ---------- Small line icons for the category rail ---------- */

export function CategoryIcon({
  category,
  color,
  size = 26,
}: {
  category: CategoryId;
  color: string;
  size?: number;
}) {
  const s = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {category === 'rice' && (
        <>
          <Path d="M3 12h18" {...s} />
          <Path d="M4.5 12c0 4.1 3.4 7.5 7.5 7.5s7.5-3.4 7.5-7.5" {...s} />
          <Path d="M7 12c.6-3.1 2.6-5.2 5-5.2s4.4 2.1 5 5.2" {...s} />
        </>
      )}
      {category === 'noodles' && (
        <>
          <Path d="M3 13h18" {...s} />
          <Path d="M4.5 13c0 3.6 3.4 6.5 7.5 6.5s7.5-2.9 7.5-6.5" {...s} />
          <Path d="M13.5 3l-3 8M18 3.5l-4.5 7.5" {...s} />
          <Path d="M6.5 10.5c1-1.2 2-1.2 3 0" {...s} />
        </>
      )}
      {category === 'soup' && (
        <>
          <Path d="M3 12h18" {...s} />
          <Path d="M4.5 12c0 4.1 3.4 7.5 7.5 7.5s7.5-3.4 7.5-7.5" {...s} />
          <Path d="M8.5 3.5c-1 1.3 1 2.4 0 3.8M12 3.5c-1 1.3 1 2.4 0 3.8M15.5 3.5c-1 1.3 1 2.4 0 3.8" {...s} />
        </>
      )}
      {category === 'kepsa' && (
        <>
          <Path d="M2.5 16h19" {...s} />
          <Path d="M4 16c.8 2.4 4 3.5 8 3.5s7.2-1.1 8-3.5" {...s} />
          <Path d="M7.5 13.5c-.3-3 1.8-5 4.3-5 2.2 0 3.4 1.6 2.6 3.6-.7 1.8-3 2.4-5 2.2" {...s} />
          <Path d="M14.6 9.2l3.2-3.2" {...s} />
          <Path d="M17 4.8a1.2 1.2 0 102 1.4" {...s} />
        </>
      )}
        {(category === 'drinks' || category === 'beverages') && (
        <>
          <Path d="M6.5 6h11l-1.4 13.3a1.9 1.9 0 01-1.9 1.7H9.8a1.9 1.9 0 01-1.9-1.7L6.5 6z" {...s} />
          <Path d="M7 10.5h10" {...s} />
          <Path d="M12.5 6l2-4" {...s} />
        </>
      )}
      {artOf(category) === 'dishes' && (
        <>
          <Path d="M3 12h18" {...s} />
          <Path d="M4.5 12c0 4.1 3.4 7.5 7.5 7.5s7.5-3.4 7.5-7.5" {...s} />
          {/* green chilli */}
          <Path d="M6.5 9.2c3 .6 6.3-.4 8.4-3" {...s} />
          <Path d="M14.9 6.2c.3-1.1 1.1-1.9 2.2-2.2" {...s} />
        </>
      )}
      {category === 'chopsuey' && (
        <>
          <Path d="M3 13h18" {...s} />
          <Path d="M4.5 13c0 3.6 3.4 6.5 7.5 6.5s7.5-2.9 7.5-6.5" {...s} />
          {/* crispy noodles */}
          <Path d="M5.5 10.5l1.6-2.2 1.6 2.2 1.6-2.2 1.6 2.2 1.6-2.2 1.6 2.2 1.6-2.2 1.6 2.2" {...s} />
        </>
      )}
      {category === 'springroll' && (
        <>
          <Rect x="2.5" y="7" width="15" height="5" rx="2.5" transform="rotate(-18 10 9.5)" {...s} />
          <Rect x="6.5" y="12.5" width="15" height="5" rx="2.5" transform="rotate(-18 14 15)" {...s} />
        </>
      )}
      {category === 'extras' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...s} />
          <Path d="M12 8v8M8 12h8" {...s} />
        </>
      )}
      {category === 'water' && (
        <>
          <Path d="M10 2.5h4" {...s} />
          <Path d="M10.5 2.5v2.2c0 .8-.4 1.5-1 2-1 .8-1.5 2-1.5 3.3V19a2.5 2.5 0 002.5 2.5h3A2.5 2.5 0 0016 19v-9c0-1.3-.5-2.5-1.5-3.3-.6-.5-1-1.2-1-2V2.5" {...s} />
          <Path d="M8 12.5h8M8 16.5h8" {...s} />
        </>
      )}
    </Svg>
  );
}

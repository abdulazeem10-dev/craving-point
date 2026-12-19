import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { OrderType } from '../store/orderStore';
import { colors } from '../theme';

export type IconName =
  | 'back'
  | 'close'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'chevron-right'
  | 'printer'
  | 'dine-in'
  | 'takeaway'
  | 'delivery'
  | 'receipt'
  | 'home'
  | 'people'
  | 'cart'
  | 'check'
  | 'resume'
  | 'archive'
  | 'person'
  | 'phone'
  | 'pin'
  | 'menu'
  | 'chart'
  | 'cash'
  | 'book'
  | 'settings'
  | 'search'
  | 'download'
  | 'upload'
  | 'sun'
  | 'moon'
  | 'clock'
  | 'wallet'
  | 'star'
  | 'lock'
  | 'logout'
  | 'camera'
  | 'mail'
  | 'grid'
  | 'building'
  | 'sparkle';

/** The icon that stands for an order type. */
export const orderTypeIcon = (type: OrderType): IconName => (type === 'dinein' ? 'dine-in' : type);

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Small line-icon set drawn in SVG so the app needs no icon font. */
export function Icon({ name, size = 22, color = colors.ink, strokeWidth = 2 }: Props) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' && <Path d="M15 5l-7 7 7 7" {...common} />}
      {name === 'close' && (
        <>
          <Line x1="6" y1="6" x2="18" y2="18" {...common} />
          <Line x1="18" y1="6" x2="6" y2="18" {...common} />
        </>
      )}
      {name === 'plus' && (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...common} />
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </>
      )}
      {name === 'minus' && <Line x1="5" y1="12" x2="19" y2="12" {...common} />}
      {name === 'trash' && (
        <>
          <Path d="M4 7h16" {...common} />
          <Path d="M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7" {...common} />
          <Path d="M6.5 7l.9 12.2c.1.9.8 1.8 1.8 1.8h5.6c1 0 1.7-.9 1.8-1.8L17.5 7" {...common} />
          <Line x1="10" y1="11" x2="10" y2="17" {...common} />
          <Line x1="14" y1="11" x2="14" y2="17" {...common} />
        </>
      )}
      {name === 'chevron-right' && <Path d="M9 5l7 7-7 7" {...common} />}
      {name === 'printer' && (
        <>
          <Path d="M7 9V3.8c0-.4.4-.8.8-.8h8.4c.4 0 .8.4.8.8V9" {...common} />
          <Rect x="3" y="9" width="18" height="8" rx="2" {...common} />
          <Rect x="7" y="14" width="10" height="7" rx="1" {...common} />
        </>
      )}
      {name === 'dine-in' && (
        <>
          {/* fork */}
          <Path d="M7 3v6.5a2 2 0 002 2h0a2 2 0 002-2V3" {...common} />
          <Line x1="9" y1="3" x2="9" y2="21" {...common} />
          {/* knife */}
          <Path d="M17 21V3c-1.9 1.3-3 3.6-3 6.5V13h3" {...common} />
        </>
      )}
      {name === 'takeaway' && (
        <>
          <Path d="M5 8h14l-1.2 11.2c-.1 1-.9 1.8-2 1.8H8.2c-1 0-1.9-.8-2-1.8L5 8z" {...common} />
          <Path d="M9 10V6.5a3 3 0 016 0V10" {...common} />
        </>
      )}
      {name === 'delivery' && (
        // Scooter with a food box on the back.
        <>
          <Rect x="2.5" y="6" width="7" height="5.5" rx="1" {...common} />
          <Path d="M3 14.8h7.6l2.6 2.7H16" {...common} />
          <Path d="M18.5 17.5L15.9 8.2H13" {...common} />
          <Circle cx="6" cy="17.6" r="2.4" {...common} />
          <Circle cx="18.5" cy="17.6" r="2.4" {...common} />
        </>
      )}
      {name === 'receipt' && (
        <>
          <Path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21V3z" {...common} />
          <Line x1="9" y1="8" x2="15" y2="8" {...common} />
          <Line x1="9" y1="12" x2="15" y2="12" {...common} />
          <Line x1="9" y1="16" x2="12" y2="16" {...common} />
        </>
      )}
      {name === 'people' && (
        // Solid, like the reference: the person in front overlaps the one behind.
        <>
          <Circle cx="16.6" cy="7.6" r="2.9" fill={color} />
          <Path d="M14.4 13.1c.7-.3 1.4-.4 2.2-.4 3 0 5.4 2.4 5.4 5.4v.9c0 .3-.2.5-.5.5h-4.3c-.2-2.6-1.2-4.8-2.8-6.4z" fill={color} />
          <Circle cx="9" cy="8.2" r="3.7" fill={color} />
          <Path d="M2 20.1c0-3.9 3.1-7 7-7s7 3.1 7 7v.4c0 .3-.3.5-.5.5h-13c-.3 0-.5-.2-.5-.5v-.4z" fill={color} />
        </>
      )}
      {name === 'cart' && (
        <>
          <Path d="M2.5 4h2.6l2.2 10.2c.1.6.7 1 1.3 1h8.6c.6 0 1.1-.4 1.3-1L20.5 7.5H6" {...common} />
          <Circle cx="9.5" cy="19.2" r="1.5" {...common} />
          <Circle cx="17" cy="19.2" r="1.5" {...common} />
        </>
      )}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...common} />}
      {name === 'resume' && (
        <>
          <Path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" {...common} />
          <Path d="M4.5 3.8v4.6h4.6" {...common} />
        </>
      )}
      {name === 'archive' && (
        <>
          <Rect x="3" y="4" width="18" height="5" rx="1.5" {...common} />
          <Path d="M5 9v9.5c0 .8.7 1.5 1.5 1.5h11c.8 0 1.5-.7 1.5-1.5V9" {...common} />
          <Line x1="10" y1="13" x2="14" y2="13" {...common} />
        </>
      )}
      {name === 'person' && (
        <>
          <Circle cx="12" cy="8" r="3.6" {...common} />
          <Path d="M4.8 20c.9-3.5 3.7-5.8 7.2-5.8s6.3 2.3 7.2 5.8" {...common} />
        </>
      )}
      {name === 'phone' && (
        <Path
          d="M6.7 3.5h2.4l1.5 4.1-2 1.3a11.5 11.5 0 006.5 6.5l1.3-2 4.1 1.5v2.4c0 1.1-.9 2.1-2.1 2.1C10.6 19.4 4.6 13.4 4.6 5.6c0-1.2 1-2.1 2.1-2.1z"
          {...common}
        />
      )}
      {name === 'pin' && (
        <>
          <Path d="M12 21s-6.5-5.9-6.5-11a6.5 6.5 0 0113 0c0 5.1-6.5 11-6.5 11z" {...common} />
          <Circle cx="12" cy="10" r="2.3" {...common} />
        </>
      )}
      {name === 'menu' && (
        <>
          <Line x1="4" y1="7" x2="20" y2="7" {...common} />
          <Line x1="4" y1="12" x2="20" y2="12" {...common} />
          <Line x1="4" y1="17" x2="20" y2="17" {...common} />
        </>
      )}
      {name === 'chart' && <Path d="M4 20h16M7 16v-5M12 16V5M17 16V8.5" {...common} />}
      {name === 'cash' && (
        <>
          <Rect x="2.5" y="6" width="19" height="12" rx="2" {...common} />
          <Circle cx="12" cy="12" r="2.6" {...common} />
          <Path d="M6 12h.01M18 12h.01" {...common} />
        </>
      )}
      {name === 'book' && (
        <>
          <Path d="M12 6.5C10.2 5 7.6 4.5 3.5 4.5V18c4.1 0 6.7.5 8.5 2 1.8-1.5 4.4-2 8.5-2V4.5c-4.1 0-6.7.5-8.5 2z" {...common} />
          <Path d="M12 6.5V20" {...common} />
        </>
      )}
      {name === 'settings' && (
        // Sliders.
        <>
          <Path d="M4 7h8.4M17.6 7H20M4 17h2.4M11.6 17H20" {...common} />
          <Circle cx="15" cy="7" r="2.6" {...common} />
          <Circle cx="9" cy="17" r="2.6" {...common} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="6.5" {...common} />
          <Path d="M16 16l4.5 4.5" {...common} />
        </>
      )}
      {name === 'download' && <Path d="M12 4v11.5M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15" {...common} />}
      {name === 'upload' && <Path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9M4.5 20h15" {...common} />}
      {name === 'sun' && (
        <>
          <Circle cx="12" cy="12" r="4" {...common} />
          <Path
            d="M12 3v1.8M12 19.2V21M3 12h1.8M19.2 12H21M5.6 5.6l1.3 1.3M17.1 17.1l1.3 1.3M18.4 5.6l-1.3 1.3M6.9 17.1l-1.3 1.3"
            {...common}
          />
        </>
      )}
      {name === 'moon' && <Path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z" {...common} />}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Path d="M12 7.5V12l3 2" {...common} />
        </>
      )}
      {name === 'wallet' && (
        <>
          <Path d="M17 9V6H6.5a2.5 2.5 0 0 0 0 5M4 8.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H6" {...common} />
          <Circle cx="16.2" cy="14" r="0.6" {...common} />
        </>
      )}
      {name === 'star' && (
        <Path d="M12 4l2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5-4-3.8L9.6 9z" {...common} />
      )}
      {name === 'lock' && (
        <>
          <Rect x="5.5" y="10.5" width="13" height="9.5" rx="2" {...common} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...common} />
        </>
      )}
      {name === 'logout' && (
        <Path d="M14 4.5H6.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H14M10.5 12H20M16.5 8.5L20 12l-3.5 3.5" {...common} />
      )}
      {name === 'camera' && (
        <>
          <Path d="M4 8.5a1 1 0 0 1 1-1h3L9.5 5h5L16 7.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" {...common} />
          <Circle cx="12" cy="13" r="3.3" {...common} />
        </>
      )}
      {name === 'mail' && (
        <>
          <Rect x="3.5" y="5.5" width="17" height="13" rx="2" {...common} />
          <Path d="M4.5 7.5L12 13l7.5-5.5" {...common} />
        </>
      )}
      {name === 'grid' && (
        <>
          <Rect x="4" y="4" width="6.5" height="6.5" rx="1.5" {...common} />
          <Rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" {...common} />
          <Rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" {...common} />
          <Rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" {...common} />
        </>
      )}
      {name === 'building' && (
        <>
          <Path d="M5 20.5V4.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v16M3 20.5h18M10 20.5v-4h4v4" {...common} />
          <Path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01" {...common} />
        </>
      )}
      {name === 'sparkle' && <Path d="M12 3.5l2.2 6.3 6.3 2.2-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z" {...common} />}
      {name === 'home' && (
        <>
          <Path d="M4 11l8-7 8 7" {...common} />
          <Path d="M6 9.5V20h12V9.5" {...common} />
          <Path d="M10 20v-5h4v5" {...common} />
        </>
      )}
    </Svg>
  );
}

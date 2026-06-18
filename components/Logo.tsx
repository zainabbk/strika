import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

const GREEN = '#00C853';
const WHITE = '#FFFFFF';
const BLACK = '#0A0A0A';

function pentagonPoints(cx: number, cy: number, radius: number, rotation = -90): string {
  return Array.from({ length: 5 }, (_, index) => {
    const angle = ((rotation + index * 72) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    return `${x},${y}`;
  }).join(' ');
}

function SoccerBallIcon({ size }: { size: number }) {
  const cx = 40;
  const cy = 40;

  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <Circle cx={cx} cy={cy} r={38} fill={BLACK} stroke={GREEN} strokeWidth={2} />
      <Circle cx={cx} cy={cy} r={36} fill={WHITE} />
      <Polygon points={pentagonPoints(cx, cy, 14)} fill={GREEN} />
      <Polygon points={pentagonPoints(cx, cy - 22, 7, -90)} fill={GREEN} />
      <Polygon points={pentagonPoints(cx + 21, cy - 7, 7, -18)} fill={GREEN} />
      <Polygon points={pentagonPoints(cx + 13, cy + 18, 7, 54)} fill={GREEN} />
      <Polygon points={pentagonPoints(cx - 13, cy + 18, 7, 126)} fill={GREEN} />
      <Polygon points={pentagonPoints(cx - 21, cy - 7, 7, 198)} fill={GREEN} />
      <Line x1={cx} y1={2} x2={cx} y2={14} stroke={GREEN} strokeWidth={1.5} />
      <Line x1={cx} y1={66} x2={cx} y2={78} stroke={GREEN} strokeWidth={1.5} />
      <Line x1={2} y1={40} x2={14} y2={40} stroke={GREEN} strokeWidth={1.5} />
      <Line x1={66} y1={40} x2={78} y2={40} stroke={GREEN} strokeWidth={1.5} />
      <Circle cx={cx} cy={cy} r={38} fill="none" stroke={GREEN} strokeWidth={2} />
    </Svg>
  );
}

interface LogoProps {
  size?: number;
  showTitle?: boolean;
}

export function Logo({ size = 80, showTitle = true }: LogoProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrapper}>
        <SoccerBallIcon size={size} />
      </View>
      {showTitle ? (
        <>
          <Text style={styles.title}>Strika</Text>
          <Text style={styles.subtitle}>World Cup Groups</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: BLACK,
  },
  iconWrapper: {
    alignItems: 'center',
    backgroundColor: BLACK,
    justifyContent: 'center',
  },
  title: {
    color: WHITE,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    color: '#AAAAAA',
    fontSize: 15,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
});

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { colors, fonts } from '../theme';

/** data: [{ value, color }] */
export default function DonutChart({ data, size = 160, stroke = 18, label, value }) {
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.value, 0);
  const gap = data.length > 1 ? 4 : 0;

  let offset = 0;
  const segments = total > 0 ? data.map((d, i) => {
    const length = (d.value / total) * circumference;
    const seg = (
      <Circle
        key={i}
        cx={c} cy={c} r={r}
        stroke={d.color} strokeWidth={stroke} fill="none" strokeLinecap="butt"
        strokeDasharray={`${Math.max(length - gap, 0.5)} ${circumference}`}
        strokeDashoffset={-offset}
      />
    );
    offset += length;
    return seg;
  }) : null;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${c}, ${c}`}>
          <Circle cx={c} cy={c} r={r} stroke={colors.surface2} strokeWidth={stroke} fill="none" />
          {segments}
        </G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 },
  label: { fontSize: 12, color: colors.sub, fontFamily: fonts.medium },
  value: { fontSize: 18, fontFamily: fonts.bold, color: colors.ink },
});

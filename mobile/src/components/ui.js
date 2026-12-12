import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, radius, soft, type } from '../theme';
import { formatMoney } from '../utils';

/** Text in the app font. <T v="h1">Hello</T> */
export function T({ v = 'body', color, center, style, ...props }) {
  return <Text {...props} style={[type[v], color && { color }, center && { textAlign: 'center' }, style]} />;
}

export function Screen({ children, scroll = true, refreshing = false, onRefresh, contentStyle, footer }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.screenContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.teal} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }, contentStyle]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

export function Card({ children, style, white }) {
  return <View style={[styles.card, white && styles.cardWhite, style]}>{children}</View>;
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button, { backgroundColor: v.bg },
        (disabled || loading) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.text} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={v.text} />}
          <Text style={[styles.buttonText, { color: v.text }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonVariants = {
  primary: { bg: colors.berry, text: colors.white },
  deep: { bg: colors.deep, text: colors.white },
  green: { bg: colors.forest, text: colors.white },
  secondary: { bg: colors.white, text: colors.deep },
  danger: { bg: colors.dangerSoft, text: colors.danger },
};

/** Round icon button: the small circles in the header, or the big black ">" button */
export function RoundButton({ icon, onPress, size = 42, dark, glass, loading, disabled, style }) {
  const bg = dark ? colors.deep : glass ? 'rgba(255,255,255,0.85)' : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        dark && { boxShadow: '0px 10px 22px rgba(1, 92, 107, 0.35)' },
        (disabled) && { opacity: 0.4 },
        pressed && { transform: [{ scale: 0.94 }] },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={dark ? colors.white : colors.ink} />
        : <Ionicons name={icon} size={size * 0.44} color={dark ? colors.white : colors.ink} />}
    </Pressable>
  );
}

export function Input({ icon, label, error, style, inputStyle, right, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      {label && <T v="label" style={{ marginBottom: 6 }}>{label}</T>}
      <View style={[styles.inputWrap, focused && { borderColor: colors.teal }, error && { borderColor: colors.danger }]}>
        {icon && <Ionicons name={icon} size={18} color={focused ? colors.teal : colors.faint} />}
        <TextInput
          placeholderTextColor={colors.faint}
          style={[styles.input, inputStyle]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {right}
      </View>
      {error ? <T v="small" color={colors.danger} style={{ marginTop: 4 }}>{error}</T> : null}
    </View>
  );
}

export function Chip({ label, icon, selected, onPress, style, small }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, small && styles.chipSmall, selected && styles.chipSelected, pressed && { opacity: 0.8 }, style]}
    >
      {icon ? <Text style={{ fontSize: small ? 13 : 15 }}>{icon}</Text> : null}
      <Text style={[styles.chipText, small && { fontSize: 12 }, selected && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

/** Text tabs with a short black bar over the active one (like "Jungle | Beach | Mountain") */
export function UnderlineTabs({ options, value, onChange }) {
  return (
    <View style={styles.tabs}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={styles.tab} hitSlop={6}>
            <View style={[styles.tabBar, active && { backgroundColor: colors.berry }]} />
            <Text style={[styles.tabText, active && { color: colors.ink, fontFamily: fonts.semibold }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function CategoryIcon({ icon, color, size = 48 }) {
  return (
    <View style={[styles.catIcon, { width: size, height: size, borderRadius: size * 0.36, backgroundColor: soft(color) }]}>
      <Text style={{ fontSize: size * 0.44 }}>{icon || '❔'}</Text>
    </View>
  );
}

export function ExpenseRow({ expense, onPress }) {
  const title = expense.description || expense.category_name || 'Expense';
  const sub = [expense.merchant, expense.category_name || 'Uncategorised'].filter(Boolean).join(' · ');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <CategoryIcon icon={expense.category_icon} color={expense.category_color} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <T v="bodyStrong" numberOfLines={1}>{title}</T>
        <T v="small" numberOfLines={1}>{sub}</T>
      </View>
      <T v="bodyStrong" style={{ marginLeft: 8 }}>−{formatMoney(expense.amount)}</T>
    </Pressable>
  );
}

export function SectionTitle({ title, action, onAction, icon }) {
  return (
    <View style={styles.sectionTitle}>
      <T v="h3" style={{ fontSize: 17 }}>{title}</T>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <T v="label" color={colors.ink} style={{ textDecorationLine: 'underline' }}>{action}</T>
        </Pressable>
      )}
      {icon && <RoundButton icon={icon} size={34} onPress={onAction} />}
    </View>
  );
}

export function StatTile({ label, value, color = colors.sky }) {
  return (
    <View style={styles.stat}>
      <T v="caption" center>{label}</T>
      <T v="h3" center color={color} numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 4 }}>{value}</T>
    </View>
  );
}

export function ProgressBar({ percent, color = colors.forest, track = colors.surface2, height = 8 }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ height, borderRadius: height / 2, width: `${Math.min(Math.max(percent, 0), 100)}%`, backgroundColor: color }} />
    </View>
  );
}

export function EmptyState({ icon = 'receipt-outline', title, message, actionTitle, onAction }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={28} color={colors.berry} /></View>
      <T v="h3" center>{title}</T>
      {message && <T v="small" center style={{ marginTop: 4 }}>{message}</T>}
      {actionTitle && <Button title={actionTitle} onPress={onAction} icon="add" style={{ marginTop: 16, paddingHorizontal: 24 }} />}
    </View>
  );
}

export function Banner({ message, tone = 'danger', icon }) {
  if (!message) return null;
  const t = {
    danger: [colors.dangerSoft, colors.danger, 'alert-circle'],
    warning: [colors.warningSoft, colors.warning, 'warning'],
    success: [colors.mint, colors.forest, 'checkmark-circle'],
  }[tone];
  return (
    <View style={[styles.banner, { backgroundColor: t[0] }]}>
      <Ionicons name={icon || t[2]} size={18} color={t[1]} />
      <T v="small" color={tone === 'success' ? colors.forest : t[1]} style={{ flex: 1, fontFamily: fonts.medium }}>{message}</T>
    </View>
  );
}

export const ErrorBanner = ({ message }) => <Banner message={message} tone="danger" />;

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator size="large" color={colors.teal} />
    </View>
  );
}

/** White label pill that sits on top of green artwork (like "La Costa · Peru") */
export function GlassPill({ children, style }) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 120, gap: 18 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18 },
  cardWhite: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  button: {
    height: 56, borderRadius: radius.pill, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20,
  },
  buttonText: { fontSize: 15, fontFamily: fonts.semibold },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface,
    borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 16, minHeight: 54,
  },
  input: {
    flex: 1, minWidth: 0, fontSize: 14, fontFamily: fonts.regular, color: colors.ink,
    paddingVertical: 14, outlineStyle: 'none',
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 15, paddingVertical: 10,
    borderRadius: radius.pill, backgroundColor: colors.surface,
  },
  chipSmall: { paddingHorizontal: 11, paddingVertical: 6 },
  chipSelected: { backgroundColor: colors.deep },
  chipText: { fontSize: 13, color: colors.ink, fontFamily: fonts.medium },
  tabs: { flexDirection: 'row', gap: 26 },
  tab: { alignItems: 'flex-start' },
  tabBar: { width: 26, height: 4, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 6 },
  tabText: { fontSize: 15, fontFamily: fonts.medium, color: colors.faint },
  catIcon: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.lg, padding: 10, paddingRight: 16,
  },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stat: {
    flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md,
    paddingVertical: 14, paddingHorizontal: 8, backgroundColor: colors.white,
  },
  empty: { alignItems: 'center', paddingVertical: 26, paddingHorizontal: 16 },
  emptyIcon: {
    width: 62, height: 62, borderRadius: 31, backgroundColor: colors.pinkSoft,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md },
  glass: {
    backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10,
  },
});

// Forest-green design system (inspired by the reference: green, white, black, big rounded cards)
export const colors = {
  bg: '#EAF6F3',          // light mint, so the app isn't plain white
  surface: '#FFFFFF',     // cards
  surface2: '#CFE5DF',    // progress tracks
  ink: '#0B2E33',
  sub: '#5C7E82',
  faint: '#9DB8BA',
  line: '#D3E7E2',
  deep: '#015C6B',        // palette: deep teal
  teal: '#0998A3',        // palette: teal
  pink: '#EDAFBA',        // palette: pink
  berry: '#D14063',       // palette: raspberry
  sage: '#A0CD99',        // palette: sage
  forest: '#268144',      // palette: green
  forestDeep: '#013E49',
  forestMid: '#0998A3',
  leaf: '#A0CD99',
  mint: '#DDEFD8',
  pinkSoft: '#FBE4E9',
  sky: '#0998A3',
  white: '#FFFFFF',
  danger: '#D14063',
  dangerSoft: '#FBE4E9',
  warning: '#D18A12',
  warningSoft: '#FBF0D7',
  success: '#268144',
};

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

export const radius = { sm: 12, md: 18, lg: 24, xl: 32, pill: 999 };

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: colors.ink, letterSpacing: -0.5 },
  h1: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.ink, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: colors.ink },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.ink },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.ink },
  small: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: colors.sub },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.sub },
  caption: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: colors.sub },
};

// "#E07A3F" -> "#E07A3F24" (same colour, see-through)
export const soft = (hex, alpha = '24') => (hex && hex.length === 7 ? hex + alpha : colors.mint);

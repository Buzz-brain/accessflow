import { forwardRef, type ComponentProps } from 'react';
import { StyleSheet, Text as RNText, type TextInstance, type TextStyle } from 'react-native';
import { useAppTheme } from '@/src/theme/ThemeProvider';

type TextProps = Omit<ComponentProps<typeof RNText>, 'ref'>;
type FontWeight = TextStyle['fontWeight'];

const GLOBAL_FONT_SCALE = 0.92;
const MIN_FONT_SIZE = 10;
const MAX_FONT_SIZE_MULTIPLIER = 2;

export function scaleFontSize(size: number, textScale = 1): number {
  return Math.max(MIN_FONT_SIZE, Math.round(size * GLOBAL_FONT_SCALE * textScale));
}

function resolveFontFamily(fontWeight: FontWeight): string {
  const value = fontWeight == null ? 'normal' : String(fontWeight);

  switch (value) {
    case '500':
      return 'Poppins_500Medium';
    case '600':
      return 'Poppins_600SemiBold';
    case 'bold':
    case '700':
    case '800':
    case '900':
      return 'Poppins_700Bold';
    default:
      return 'Poppins_400Regular';
  }
}

export const Text = forwardRef<TextInstance, TextProps>(function Text({ style, ...props }, ref) {
  const theme = useAppTheme();
  const flattenedStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const fontFamily = resolveFontFamily(flattenedStyle?.fontWeight);
  const scaledStyle = flattenedStyle
    ? {
        ...flattenedStyle,
        fontSize: typeof flattenedStyle.fontSize === 'number'
          ? scaleFontSize(flattenedStyle.fontSize, theme.textScale)
          : flattenedStyle.fontSize,
        lineHeight: typeof flattenedStyle.lineHeight === 'number'
          ? Math.max(MIN_FONT_SIZE + 2, Math.round(flattenedStyle.lineHeight * GLOBAL_FONT_SCALE * theme.textScale))
          : flattenedStyle.lineHeight
      }
    : undefined;

  return (
    <RNText
      ref={ref}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      style={[{ fontFamily }, scaledStyle]}
      {...props}
    />
  );
});

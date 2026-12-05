import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { COLORS } from '../theme/theme';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ size = 'lg', showTagline = true }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 88 : 38;

  return (
    <View style={[styles.container, size === 'sm' && styles.rowContainer]}>
      <Svg width={iconSize} height={iconSize} viewBox="0 0 100 100">
        {/* Outer circular leaf wreath */}
        <Circle
          cx="50"
          cy="50"
          r="43"
          stroke={COLORS.leafGreen}
          strokeWidth="4"
          fill="#FFFFFF"
        />
        <Path
          d="M18 55 C16 30, 38 12, 68 18 C54 24, 34 34, 24 58 Z"
          fill={COLORS.leafGreen}
        />
        <Path
          d="M82 45 C84 70, 62 88, 32 82 C46 76, 66 66, 76 42 Z"
          fill="#1B9A5D"
        />
        {/* Medical Cross */}
        <Path
          d="M42 28 H58 V42 H72 V58 H58 V72 H42 V58 H28 V42 H42 Z"
          fill={COLORS.crossBlue}
        />
      </Svg>

      <View style={size === 'sm' ? styles.smTextWrap : styles.lgTextWrap}>
        <Text style={size === 'lg' ? styles.titleLg : styles.titleSm}>
          AR Pharmacy
        </Text>
        {showTagline && size === 'lg' ? (
          <Text style={styles.tagline}>Your health, delivered fast</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lgTextWrap: {
    alignItems: 'center',
    marginTop: 10,
  },
  smTextWrap: {
    alignItems: 'flex-start',
  },
  titleLg: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.4,
  },
  titleSm: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tagline: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
});

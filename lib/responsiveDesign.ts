import { useWindowDimensions, ViewStyle, TextStyle, StyleProp } from 'react-native';

/**
 * Responsive Design Breakpoints
 * Aligned with RESPONSIVE-DESIGN-AUDIT.md standards
 */
export const BREAKPOINTS = {
  SMALL_MOBILE: 360,
  MOBILE: 375,
  LARGE_MOBILE: 430,
  TABLET: 600,
  LARGE_TABLET: 850,
  DESKTOP: 1000,
  LARGE_DESKTOP: 1440,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;

/**
 * Custom hook for responsive design
 * Returns boolean flags and computed values based on current window size
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();

  // Breakpoint checks
  const isSmallMobile = width < BREAKPOINTS.SMALL_MOBILE;
  const isMobile = width < BREAKPOINTS.TABLET;
  const isLargeMobile = width >= BREAKPOINTS.LARGE_MOBILE && width < BREAKPOINTS.TABLET;
  const isTablet = width >= BREAKPOINTS.TABLET && width < BREAKPOINTS.DESKTOP;
  const isLargeTablet = width >= BREAKPOINTS.LARGE_TABLET && width < BREAKPOINTS.DESKTOP;
  const isDesktop = width >= BREAKPOINTS.DESKTOP;
  const isLargeDesktop = width >= BREAKPOINTS.LARGE_DESKTOP;

  // Layout flags
  const useBottomNav = !isDesktop;
  const useSidebar = isDesktop;
  const useStackedLayout = isMobile;
  const useGridLayout = isTablet || isDesktop;

  // Orientation
  const isPortrait = height > width;
  const isLandscape = width > height;
  const isShortHeight = height < 700;

  return {
    width,
    height,
    // Breakpoints
    isSmallMobile,
    isMobile,
    isLargeMobile,
    isTablet,
    isLargeTablet,
    isDesktop,
    isLargeDesktop,
    // Layout
    useBottomNav,
    useSidebar,
    useStackedLayout,
    useGridLayout,
    // Orientation
    isPortrait,
    isLandscape,
    isShortHeight,
  };
}

/**
 * Get responsive spacing values
 */
export function getResponsiveSpacing(currentWidth: number): {
  containerPadding: number;
  elementGap: number;
  itemMargin: number;
  borderRadius: number;
} {
  if (currentWidth < BREAKPOINTS.SMALL_MOBILE) {
    return { containerPadding: 12, elementGap: 8, itemMargin: 8, borderRadius: 12 };
  }
  if (currentWidth < BREAKPOINTS.TABLET) {
    return { containerPadding: 16, elementGap: 12, itemMargin: 10, borderRadius: 14 };
  }
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    return { containerPadding: 20, elementGap: 14, itemMargin: 12, borderRadius: 16 };
  }
  return { containerPadding: 24, elementGap: 16, itemMargin: 14, borderRadius: 18 };
}

/**
 * Get responsive font sizes
 */
export function getResponsiveFontSize(currentWidth: number): {
  h1: number;
  h2: number;
  h3: number;
  body: number;
  small: number;
} {
  if (currentWidth < BREAKPOINTS.SMALL_MOBILE) {
    return { h1: 24, h2: 20, h3: 16, body: 13, small: 11 };
  }
  if (currentWidth < BREAKPOINTS.TABLET) {
    return { h1: 28, h2: 22, h3: 18, body: 14, small: 12 };
  }
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    return { h1: 32, h2: 26, h3: 20, body: 15, small: 13 };
  }
  return { h1: 36, h2: 28, h3: 22, body: 16, small: 14 };
}

/**
 * Get responsive grid columns
 */
export function getResponsiveColumns(currentWidth: number): number {
  if (currentWidth < BREAKPOINTS.TABLET) {
    return 1;
  }
  if (currentWidth < BREAKPOINTS.LARGE_TABLET) {
    return 2;
  }
  if (currentWidth < BREAKPOINTS.LARGE_DESKTOP) {
    return 3;
  }
  return 4;
}

/**
 * Get responsive item width (for FlatList or grid)
 */
export function getResponsiveItemWidth(
  currentWidth: number,
  containerPadding: number,
  gap: number,
  columns: number
): number {
  const contentWidth = currentWidth - containerPadding * 2;
  const totalGapWidth = gap * (columns - 1);
  return (contentWidth - totalGapWidth) / columns;
}

/**
 * Get max width constraint for desktop layouts
 */
export function getResponsiveMaxWidth(currentWidth: number): number | undefined {
  if (currentWidth >= BREAKPOINTS.LARGE_DESKTOP) {
    return 1400; // Prevent content from stretching too wide
  }
  if (currentWidth >= BREAKPOINTS.DESKTOP) {
    return 1200;
  }
  return undefined; // No max width on smaller screens
}

/**
 * Get responsive sidebar width
 */
export function getSidebarWidth(currentWidth: number, isExpanded: boolean): number {
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    return 0; // No sidebar on mobile/tablet
  }
  return isExpanded ? 280 : 80; // Expanded vs collapsed
}

/**
 * Get responsive bottom nav height
 */
export function getBottomNavHeight(currentWidth: number): number {
  if (currentWidth >= BREAKPOINTS.DESKTOP) {
    return 0; // No bottom nav on desktop
  }
  return 64; // Standard height for mobile
}

/**
 * Get responsive hero image/ring size
 */
export function getHeroSize(currentWidth: number, baseSize: number): number {
  if (currentWidth < BREAKPOINTS.SMALL_MOBILE) {
    return baseSize * 0.75;
  }
  if (currentWidth < BREAKPOINTS.TABLET) {
    return baseSize * 0.9;
  }
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    return baseSize;
  }
  return baseSize * 1.2;
}

/**
 * Conditional styles based on responsive state
 */
export function getResponsiveContainerStyle(
  currentWidth: number,
  isDesktop: boolean
): StyleProp<ViewStyle> {
  const spacing = getResponsiveSpacing(currentWidth);
  const maxWidth = getResponsiveMaxWidth(currentWidth);

  return {
    paddingHorizontal: spacing.containerPadding,
    paddingVertical: spacing.containerPadding,
    ...(isDesktop && {
      maxWidth,
      alignSelf: 'center',
      width: '100%',
    }),
  };
}

/**
 * Get card width for responsive layouts
 */
export function getCardWidth(
  currentWidth: number,
  containerPadding: number,
  gap: number
): number | string {
  if (currentWidth < BREAKPOINTS.TABLET) {
    return '100%'; // Full width on mobile
  }
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    // 2 columns on tablet
    const contentWidth = currentWidth - containerPadding * 2;
    return (contentWidth - gap) / 2;
  }
  // 3 columns on desktop
  const contentWidth = currentWidth - containerPadding * 2;
  return (contentWidth - gap * 2) / 3;
}

/**
 * Get safe padding for notched devices
 */
export function getSafePadding(
  currentWidth: number,
  insets: { top: number; bottom: number; left: number; right: number }
): {
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
} {
  const basePadding = getResponsiveSpacing(currentWidth).containerPadding;

  return {
    paddingTop: basePadding + insets.top,
    paddingBottom: basePadding + insets.bottom,
    paddingLeft: basePadding + insets.left,
    paddingRight: basePadding + insets.right,
  };
}

/**
 * Get responsive list item padding
 */
export function getListItemPadding(currentWidth: number): {
  horizontal: number;
  vertical: number;
} {
  const spacing = getResponsiveSpacing(currentWidth);
  return {
    horizontal: spacing.containerPadding,
    vertical: spacing.elementGap,
  };
}

/**
 * Check if layout should stack or be side-by-side
 */
export function shouldStackLayout(currentWidth: number): boolean {
  return currentWidth < BREAKPOINTS.TABLET;
}

/**
 * Get responsive aspect ratio
 */
export function getResponsiveAspectRatio(currentWidth: number): number {
  if (currentWidth < BREAKPOINTS.TABLET) {
    return 1; // Square on mobile
  }
  if (currentWidth < BREAKPOINTS.DESKTOP) {
    return 1.2; // Slightly wider on tablet
  }
  return 1.5; // Much wider on desktop
}

/**
 * Detect if in fullscreen mode (bottom nav hidden, extra vertical space)
 */
export function isFullscreenLayout(width: number, height: number): boolean {
  const aspect = height / width;
  // If aspect ratio is very tall (> 2:1), likely fullscreen
  return aspect > 2;
}

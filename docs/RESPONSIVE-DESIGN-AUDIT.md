# Responsive Design Audit & Fixes

## Viewport Standards for Testing

- **Mobile**: < 375px (iPhone SE, small Android)
- **Mobile+**: 375-430px (iPhone 12, most Android)
- **Tablet**: 600-850px (iPad mini, 7-8" tablets)
- **Desktop/Laptop**: 1000px+ (iPad Pro, desktop, laptop)

## Key Surfaces to Audit

### 1. Home Screen (app/(tabs)/index.tsx)
**Mobile Issues** (< 375px):
- [ ] Hero ring size responsive (HERO_RING_MOBILE = 144, scales down further)
- [ ] Focus topics card stack readable
- [ ] Hero CTA button fits on screen
- [ ] Weekly calendar cells visible without horizontal scroll
- [ ] Achievements carousel doesn't overflow
- [ ] Study planner cards stack vertically

**Tablet+ Issues** (> 600px):
- [ ] Transition to sidebar layout correct
- [ ] Two-column layout for planner items
- [ ] Hero section wide enough but not too stretched
- [ ] Grid-based layout for achievements

**Required Changes**:
```typescript
// app/(tabs)/index.tsx
const isMobile = width < 375;
const isTablet = width >= 600 && width < 1000;
const isDesktop = width >= 1000;

// Adjust hero ring size
const heroRingSize = isMobile ? 120 : HERO_RING_MOBILE;

// Conditional layouts
<View style={[isDesktop && styles.sidebarLayout, isTablet && styles.tabletLayout]}>
  ...
</View>
```

---

### 2. Practice Flow (app/practice/[subject].tsx)
**Mobile Issues**:
- [ ] Question text readable without horizontal scroll
- [ ] Multiple choice options stack vertically
- [ ] Timer and progress bar fit at top
- [ ] Option selection doesn't cut off text
- [ ] Difficulty selector responsive

**Tablet+ Issues**:
- [ ] Option cards display 2 per row
- [ ] Question panel takes appropriate width
- [ ] Side panel info visible without overlap

---

### 3. Learn/Lessons (app/(tabs)/learn.tsx & app/learn/[lessonId].tsx)
**Mobile Issues**:
- [ ] Lesson cards stack single column
- [ ] Text content readable with proper line height
- [ ] Code blocks / diagrams scale to screen
- [ ] Navigation arrows for long content

**Tablet+ Issues**:
- [ ] Lesson detail: 60% content, 40% sidebar
- [ ] Two-column lesson list

---

### 4. Flashcards (app/flashcards.tsx)
**Mobile Issues**:
- [ ] Card flips smoothly on small screens
- [ ] Subject filter buttons wrap if needed
- [ ] Card navigation buttons accessible
- [ ] Progress counter visible

**Tablet+ Issues**:
- [ ] Larger card size for better readability
- [ ] Side panel for deck info

---

### 5. Planner (app/planner.tsx)
**Mobile Issues**:
- [ ] Calendar grid readable on small screens
- [ ] Month/week navigation clear
- [ ] Study schedule table scrollable horizontally if needed
- [ ] Edit buttons accessible

**Tablet+ Issues**:
- [ ] Full month calendar visible
- [ ] Schedule cards wider

---

### 6. Progress/Analytics (app/(tabs)/progress.tsx)
**Mobile Issues**:
- [ ] Charts scale to screen width
- [ ] Tabs don't overflow
- [ ] Achievement badges grid 2-3 per row
- [ ] Stats cards readable

**Tablet+ Issues**:
- [ ] Charts larger and more readable
- [ ] 4-5 badges per row

---

### 7. More Menu (app/(tabs)/more.tsx)
**Mobile Issues**:
- [ ] Menu items single column on small screens
- [ ] Item height appropriate
- [ ] Text truncates appropriately if needed

**Tablet+ Issues**:
- [ ] Two-column grid layout on wider screens
- [ ] Custom pages list responsive

---

### 8. Inbox/Notifications (app/inbox.tsx)
**Mobile Issues**:
- [ ] Notification items readable
- [ ] Action buttons don't overlap text
- [ ] Icons sized appropriately

---

### 9. Bottom Navigation (app/(tabs)/_layout.tsx)
**All Widths**:
- [ ] Visible on mobile (< 600px)
- [ ] Hidden on tablet+ (> 600px) - switches to sidebar
- [ ] Icons and labels fit
- [ ] No overlap with screen content

**Sidebar Navigation** (missing/needs verification):
- [ ] Should appear on tablet/desktop
- [ ] Consistent with bottom nav items
- [ ] Collapsible on smaller tablets

---

## Common Responsive Patterns to Use

### 1. Conditional Rendering by Breakpoint
```typescript
import { useWindowDimensions } from 'react-native';

export function MyScreen() {
  const { width } = useWindowDimensions();
  const isMobile = width < 375;
  const isTablet = width >= 600;
  
  return (
    <ScrollView>
      {isTablet && <DesktopSidebar />}
      {isMobile && <MobileTabs />}
      <MainContent />
    </ScrollView>
  );
}
```

### 2. Responsive Spacing and Typography
```typescript
// Use percentage-based widths
const itemWidth = isMobile ? '100%' : isTablet ? '48%' : '32%';

// Font sizes that scale
const fontSize = isMobile ? 14 : isTablet ? 16 : 18;

// Padding that scales
const containerPadding = isMobile ? 16 : isTablet ? 20 : 28;
```

### 3. Responsive Layouts
```typescript
// Option 1: Flex-based responsive grid
<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
  {items.map(item => (
    <View key={item.id} style={{ width: isTablet ? '48%' : '100%', flex: 1 }}>
      <Item />
    </View>
  ))}
</View>

// Option 2: FlatList with dynamic columns
<FlatList
  data={items}
  numColumns={isMobile ? 1 : isTablet ? 2 : 3}
  key={`${numColumns}`} // Force re-render on column change
  renderItem={({ item }) => <ItemCard item={item} />}
/>
```

### 4. Max Width Constraint for Desktop
```typescript
<ScrollView contentContainerStyle={[
  styles.container,
  isDesktop && { maxWidth: 1200, alignSelf: 'center', width: '100%' }
]}>
  <Content />
</ScrollView>
```

---

## Testing Tools & Approach

### 1. Manual Testing
- Use Expo Go or web preview
- Test on actual devices if possible
- Use browser DevTools responsive mode for web
- Test orientation changes

### 2. Automated Checks
```typescript
// Test each screen with different widths
const testWidths = [360, 375, 430, 768, 1024, 1200];
for (const width of testWidths) {
  // Render and verify layout
}
```

### 3. Breakpoint Documentation
Create constants file for breakpoints:
```typescript
// constants/breakpoints.ts
export const BREAKPOINTS = {
  SMALL_MOBILE: 360,
  MOBILE: 375,
  LARGE_MOBILE: 430,
  TABLET: 600,
  LARGE_TABLET: 850,
  DESKTOP: 1000,
  LARGE_DESKTOP: 1440,
} as const;

export const useResponsive = () => {
  const { width } = useWindowDimensions();
  return {
    isMobile: width < BREAKPOINTS.TABLET,
    isTablet: width >= BREAKPOINTS.TABLET && width < BREAKPOINTS.DESKTOP,
    isDesktop: width >= BREAKPOINTS.DESKTOP,
  };
};
```

---

## Bottom Navigation → Sidebar Transition

Currently the app uses bottom navigation on all screens. For desktop/tablet+, should transition to sidebar:

**Issues to Fix**:
1. **Bottom nav visible on desktop**: Should be hidden/replaced with sidebar
2. **No sidebar implementation**: Tablet/desktop need left sidebar with main nav
3. **Sidebar collision detection**: Ensure no overlap with content

**Implementation**:
```typescript
// app/(tabs)/_layout.tsx
export default function TabLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1000;
  
  if (isDesktop) {
    return <DesktopLayout />;
  }
  
  return <BottomTabNavigator />;
}

// New component: DesktopLayout
function DesktopLayout() {
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <Sidebar />
      <MainContent />
    </View>
  );
}
```

---

## Quick Wins (High Impact, Low Effort)

1. **Add BREAKPOINTS constant** - Use consistent widths across app
2. **Create useResponsive hook** - Centralize responsive logic
3. **Fix max-width on desktop** - Prevent super-wide layouts
4. **Verify bottom nav hidden on tablet+** - Or add sidebar
5. **Test all screens on 3 sizes**: Mobile (375), Tablet (768), Desktop (1024)

---

## Testing Checklist

- [ ] Home page readable on all 3 breakpoints
- [ ] Practice flow works on mobile (360-430px)
- [ ] Lessons readable on tablet (600-850px)
- [ ] Progress charts scale appropriately
- [ ] No horizontal scroll on mobile
- [ ] No text cutoff on any width
- [ ] Bottom nav visible on mobile, hidden on desktop
- [ ] Sidebar appears on desktop/tablet
- [ ] Transitions between sizes smooth
- [ ] Portrait and landscape both work
- [ ] Safe area insets respected on notch devices

---

## Notes for Implementation

- Use `useWindowDimensions()` for dynamic sizing
- Consider using FlatList with dynamic `numColumns` for grid layouts
- Test with actual device or Expo Go app, not just web
- Remember: Android phones often have smaller width than iOS equivalents
- SafeArea must be applied to avoid notch/home indicator overlap

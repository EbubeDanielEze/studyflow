import type { LucideIcon } from 'lucide-react-native';
import { BookMarked, BookText, Brain, CalendarDays, CircleHelp, Info, MessageSquareQuote, Settings, Sparkles, Target } from 'lucide-react-native';

const ICON_MAP: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  book: BookText,
  bookmark: BookMarked,
  brain: Brain,
  target: Target,
  calendar: CalendarDays,
  info: Info,
  help: CircleHelp,
  feedback: MessageSquareQuote,
  settings: Settings,
};

export const CMS_ICON_OPTIONS = Object.keys(ICON_MAP);

export function resolveCmsIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? Sparkles;
}

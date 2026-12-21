export type PaperSize = 'letter' | 'a4';

export interface PaperConfig {
  id: PaperSize;
  shortLabel: string;
  label: string;
  widthPt: number;
  heightPt: number;
  marginPt: number;
}

export type ThemeId =
  | 'ink-saver'
  | 'warm-boho'
  | 'classic-navy'
  | 'botanical-sage';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isPro: boolean;
  swatchClasses: [string, string, string];
}

export type DateMode = 'undated' | 'dated';
export type TimeInterval = 30 | 60;
export type TimeFormat = '12h' | '24h';
export type NotesStyle = 'ruled' | 'dot-grid';

export interface DailyPlannerSettings {
  title: string;
  subtitle: string;
  dateMode: DateMode;
  startDate: string;
  dayCount: number;
  startHour: number;
  endHour: number;
  timeInterval: TimeInterval;
  timeFormat: TimeFormat;
  showWaterTracker: boolean;
  showMeals: boolean;
  showMood: boolean;
  showNotes: boolean;
  notesStyle: NotesStyle;
  showGratitude: boolean;
}

export type HostTier = 'free' | 'pro';

export interface HostContext {
  tier: HostTier;
  remainingQuota: number;
}

export interface ExportMeta {
  pageSize: PaperSize;
  widthPt: number;
  heightPt: number;
  filename: string;
  isProTheme: boolean;
  requestId?: string;
}

export interface ExportPayload extends ExportMeta {
  requestId: string;
  svgs: string[];
}

export type ExportMode = 'ios' | 'android' | 'iframe' | 'standalone';

export interface ExportResult {
  mode: ExportMode;
  requestId: string;
  pageCount: number;
  totalBytes: number;
  payload: ExportPayload;
}

export type ExportCompleteStatus = 'success' | 'error' | 'cancelled';

export interface ExportCompleteEvent {
  requestId?: string;
  status: ExportCompleteStatus;
  message?: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
}

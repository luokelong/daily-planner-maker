import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import {
  DailyPlannerCanvas,
  THEME_OPTIONS,
} from './components/DailyPlannerCanvas';
import type {
  DailyPlannerSettings,
  DateMode,
  HostContext,
  HostTier,
  NotesStyle,
  PaperSize,
  ThemeId,
  TimeFormat,
  TimeInterval,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

interface PlannerFormState extends DailyPlannerSettings, Record<string, unknown> {
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'daily-planner-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

const DEFAULT_FORM_STATE: PlannerFormState = {
  title: 'Daily Planner',
  subtitle: 'Focus on what matters most today',
  dateMode: 'undated',
  startDate: getLocalTodayIso(),
  dayCount: 5,
  startHour: 6,
  endHour: 21,
  timeInterval: 60,
  timeFormat: '12h',
  showWaterTracker: true,
  showMeals: false,
  showMood: false,
  showNotes: true,
  notesStyle: 'ruled',
  showGratitude: false,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const START_HOURS = [5, 6, 7, 8, 9, 10] as const;
const END_HOURS = [17, 18, 19, 20, 21, 22, 23] as const;
const DAY_COUNTS = [1, 2, 3, 4, 5, 6, 7] as const;

function formatHourOption(hour24: number, format: TimeFormat): string {
  if (format === '24h') {
    return `${String(hour24).padStart(2, '0')}:00`;
  }
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:00 ${suffix}`;
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: PlannerFormState
): PlannerFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 60) : defaults.title;
  const subtitle =
    typeof raw.subtitle === 'string'
      ? raw.subtitle.slice(0, 90)
      : defaults.subtitle;
  const dateMode: DateMode =
    raw.dateMode === 'undated' || raw.dateMode === 'dated'
      ? raw.dateMode
      : defaults.dateMode;
  const startDate = isValidIsoDate(raw.startDate)
    ? raw.startDate
    : defaults.startDate;
  const rawDayCount =
    typeof raw.dayCount === 'number' && Number.isInteger(raw.dayCount)
      ? raw.dayCount
      : defaults.dayCount;
  const dayCount = Math.min(7, Math.max(1, rawDayCount));

  const rawStart =
    typeof raw.startHour === 'number' && Number.isInteger(raw.startHour)
      ? raw.startHour
      : defaults.startHour;
  const startHour = Math.min(10, Math.max(5, rawStart));

  const rawEnd =
    typeof raw.endHour === 'number' && Number.isInteger(raw.endHour)
      ? raw.endHour
      : defaults.endHour;
  const endHour = Math.min(23, Math.max(Math.max(17, startHour + 4), rawEnd));

  const timeInterval: TimeInterval =
    raw.timeInterval === 30 || raw.timeInterval === 60
      ? raw.timeInterval
      : defaults.timeInterval;
  const timeFormat: TimeFormat =
    raw.timeFormat === '12h' || raw.timeFormat === '24h'
      ? raw.timeFormat
      : defaults.timeFormat;

  const showWaterTracker =
    typeof raw.showWaterTracker === 'boolean'
      ? raw.showWaterTracker
      : defaults.showWaterTracker;
  const showMeals =
    typeof raw.showMeals === 'boolean' ? raw.showMeals : defaults.showMeals;
  const showMood =
    typeof raw.showMood === 'boolean' ? raw.showMood : defaults.showMood;
  const showNotes =
    typeof raw.showNotes === 'boolean' ? raw.showNotes : defaults.showNotes;
  const notesStyle: NotesStyle =
    raw.notesStyle === 'ruled' || raw.notesStyle === 'dot-grid'
      ? raw.notesStyle
      : defaults.notesStyle;
  const showGratitude =
    typeof raw.showGratitude === 'boolean'
      ? raw.showGratitude
      : defaults.showGratitude;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    title,
    subtitle,
    dateMode,
    startDate,
    dayCount,
    startHour,
    endHour,
    timeInterval,
    timeFormat,
    showWaterTracker,
    showMeals,
    showMood,
    showNotes,
    notesStyle,
    showGratitude,
    paperSize,
    themeId,
  };
}

function toSafeFilename(
  rawTitle: string,
  dateMode: DateMode,
  startDate: string,
  dayCount: number
): string {
  const baseSlug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  if (!baseSlug) {
    return `${TOOL_SLUG}.pdf`;
  }
  if (dateMode === 'dated') {
    const suffix = dayCount > 1 ? `${startDate}-${dayCount}days` : startDate;
    return `${baseSlug}-${suffix}.pdf`;
  }
  return `${baseSlug}.pdf`;
}

interface SectionToggleOption {
  field:
    | 'showWaterTracker'
    | 'showMeals'
    | 'showMood'
    | 'showNotes'
    | 'showGratitude';
  label: string;
  description: string;
}

const SECTION_TOGGLES: SectionToggleOption[] = [
  {
    field: 'showWaterTracker',
    label: 'Hydration Tracker',
    description: '8 color-in water droplets',
  },
  {
    field: 'showMeals',
    label: 'Meals Log',
    description: 'Breakfast, lunch, dinner & snacks',
  },
  {
    field: 'showMood',
    label: 'Mood & Energy',
    description: '5 mood faces plus energy scale',
  },
  {
    field: 'showNotes',
    label: 'Notes & Ideas',
    description: 'Expandable ruled or dot-grid area',
  },
  {
    field: 'showGratitude',
    label: 'Evening Reflection',
    description: "Today's win & gratitude prompts",
  },
];

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    title,
    subtitle,
    dateMode,
    startDate,
    dayCount,
    startHour,
    endHour,
    timeInterval,
    timeFormat,
    showWaterTracker,
    showMeals,
    showMood,
    showNotes,
    notesStyle,
    showGratitude,
    paperSize,
    themeId,
  } = formState;

  const pageCount = dateMode === 'dated' ? dayCount : 1;

  const updateFormField = useCallback(
    <K extends keyof PlannerFormState>(field: K, value: PlannerFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (
        event.requestId &&
        active?.requestId &&
        event.requestId !== active.requestId
      ) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ??
            'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback(
    (pageIndex: number, el: SVGSVGElement | null) => {
      svgRefs.current[pageIndex] = el;
    },
    []
  );

  const handleReset = useCallback(() => {
    setFormState({
      ...DEFAULT_FORM_STATE,
      startDate: getLocalTodayIso(),
    });
    showToast({
      tone: 'info',
      title: 'Planner reset',
      detail:
        'Restored default schedule hours, undated US Letter layout, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null
      ? devTierOverride
      : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title, dateMode, startDate, dayCount);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (
          !isExportingRef.current ||
          activeExportRef.current?.requestId !== requestId
        ) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail:
              'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (
          !isExportingRef.current ||
          activeExportRef.current?.requestId !== requestId
        ) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import(
                './utils/devPdfExport'
              );
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (
                !isExportingRef.current ||
                activeExportRef.current?.requestId !== requestId
              ) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (
                !isExportingRef.current ||
                activeExportRef.current?.requestId !== requestId
              ) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail:
                  'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const plannerSettings: DailyPlannerSettings = useMemo(
    () => ({
      title,
      subtitle,
      dateMode,
      startDate,
      dayCount,
      startHour,
      endHour,
      timeInterval,
      timeFormat,
      showWaterTracker,
      showMeals,
      showMood,
      showNotes,
      notesStyle,
      showGratitude,
    }),
    [
      title,
      subtitle,
      dateMode,
      startDate,
      dayCount,
      startHour,
      endHour,
      timeInterval,
      timeFormat,
      showWaterTracker,
      showMeals,
      showMood,
      showNotes,
      notesStyle,
      showGratitude,
    ]
  );

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">
        Paper Size
      </span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2
          className="w-4 h-4 text-slate-200 shrink-0 animate-spin"
          aria-hidden="true"
        />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download
          className="w-4 h-4 text-slate-200 shrink-0"
          aria-hidden="true"
        />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Planner Header & Dates */}
      <section aria-labelledby="section-header" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-header" className="text-xs font-semibold text-slate-900">
            1. Header &amp; Dates
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="planner-title"
              className="text-xs font-medium text-slate-700"
            >
              Planner Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/60
            </span>
          </div>
          <input
            id="planner-title"
            type="text"
            value={title}
            maxLength={60}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Daily Planner"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="planner-subtitle"
              className="text-xs font-medium text-slate-700"
            >
              Focus Line <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {subtitle.length}/90
            </span>
          </div>
          <input
            id="planner-subtitle"
            type="text"
            value={subtitle}
            maxLength={90}
            onChange={(e) => updateFormField('subtitle', e.target.value)}
            placeholder="Focus on what matters most today"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        {/* Date Mode */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Date Mode
          </span>
          <div
            role="group"
            aria-label="Date mode"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {(
              [
                { value: 'undated', label: 'Undated Sheet' },
                { value: 'dated', label: 'Dated Pack' },
              ] as const
            ).map((opt) => {
              const selected = dateMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateFormField('dateMode', opt.value)}
                  className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {dateMode === 'dated' ? (
          <div className="space-y-3 pt-0.5">
            <div className="space-y-1.5">
              <label
                htmlFor="planner-start-date"
                className="text-xs font-medium text-slate-700 block"
              >
                Start Date
              </label>
              <input
                id="planner-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  if (isValidIsoDate(e.target.value)) {
                    updateFormField('startDate', e.target.value);
                  }
                }}
                className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  Days to Generate
                </span>
                <span className="text-[11px] text-slate-500 font-tabular">
                  {dayCount === 1 ? '1 page' : `${dayCount} consecutive pages`}
                </span>
              </div>
              <div
                role="group"
                aria-label="Days to generate"
                className="grid grid-cols-7 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
              >
                {DAY_COUNTS.map((count) => {
                  const selected = dayCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateFormField('dayCount', count)}
                      className={`min-h-[32px] py-1 rounded-lg text-xs font-medium font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        selected
                          ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Daily Schedule */}
      <section aria-labelledby="section-schedule" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="section-schedule"
            className="text-xs font-semibold text-slate-900"
          >
            2. Daily Schedule
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            {formatHourOption(startHour, timeFormat)} –{' '}
            {formatHourOption(endHour, timeFormat)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <label
              htmlFor="schedule-start-hour"
              className="text-xs font-medium text-slate-700 block"
            >
              Start Hour
            </label>
            <select
              id="schedule-start-hour"
              value={startHour}
              onChange={(e) => {
                const nextStart = Number(e.target.value);
                setFormState((prev) => ({
                  ...prev,
                  startHour: nextStart,
                  endHour: Math.max(prev.endHour, nextStart + 4),
                }));
              }}
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
            >
              {START_HOURS.map((h) => (
                <option key={h} value={h}>
                  {formatHourOption(h, timeFormat)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="schedule-end-hour"
              className="text-xs font-medium text-slate-700 block"
            >
              End Hour
            </label>
            <select
              id="schedule-end-hour"
              value={endHour}
              onChange={(e) => updateFormField('endHour', Number(e.target.value))}
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm font-tabular text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
            >
              {END_HOURS.filter((h) => h >= startHour + 4).map((h) => (
                <option key={h} value={h}>
                  {formatHourOption(h, timeFormat)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">
              Slot Interval
            </span>
            <div
              role="group"
              aria-label="Slot interval"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
            >
              {([60, 30] as TimeInterval[]).map((intervalVal) => {
                const selected = timeInterval === intervalVal;
                return (
                  <button
                    key={intervalVal}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateFormField('timeInterval', intervalVal)}
                    className={`min-h-[32px] px-2 py-1 rounded-lg text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {intervalVal} min
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">
              Clock Format
            </span>
            <div
              role="group"
              aria-label="Clock format"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
            >
              {(
                [
                  { value: '12h', label: '12-Hour' },
                  { value: '24h', label: '24-Hour' },
                ] as const
              ).map((fmt) => {
                const selected = timeFormat === fmt.value;
                return (
                  <button
                    key={fmt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateFormField('timeFormat', fmt.value)}
                    className={`min-h-[32px] px-2 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Planner Sections */}
      <section aria-labelledby="section-modules" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="section-modules"
            className="text-xs font-semibold text-slate-900"
          >
            3. Planner Sections
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Top 3 &amp; To-Do always on
          </span>
        </div>

        <div className="space-y-2">
          {SECTION_TOGGLES.map((item) => {
            const isChecked = formState[item.field];
            return (
              <button
                key={item.field}
                type="button"
                role="switch"
                aria-checked={isChecked}
                onClick={() => updateFormField(item.field, !isChecked)}
                className={`w-full px-3 py-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isChecked
                    ? 'border-slate-900 bg-slate-50/90'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-900 block leading-snug">
                    {item.label}
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-snug mt-0.5">
                    {item.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    isChecked
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </span>
              </button>
            );
          })}
        </div>

        {showNotes ? (
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-medium text-slate-700 block">
              Notes Line Style
            </span>
            <div
              role="group"
              aria-label="Notes line style"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
            >
              {(
                [
                  { value: 'ruled', label: 'Ruled Lines' },
                  { value: 'dot-grid', label: 'Dot Grid' },
                ] as const
              ).map((styleOpt) => {
                const selected = notesStyle === styleOpt.value;
                return (
                  <button
                    key={styleOpt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateFormField('notesStyle', styleOpt.value)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {styleOpt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2
          id="print-guide-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) smooth paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at Actual Size (100%)
          </strong>
          Disable &ldquo;Fit to Page&rdquo; in your PDF viewer so writing lines,
          checkboxes, and 0.5 in margins stay true to scale.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Binder &amp; Clipboard Ready
          </strong>
          Every page keeps a 36 pt (0.5 in) safe perimeter—ample clearance for
          3-ring hole punches, discbound notebooks, or desk clipboards.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Batch Print Multi-Day Packs
          </strong>
          Switch to Dated Pack (1–7 days) to print an entire week at once, or
          print multiple copies of an Undated Sheet for everyday reuse.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Daily Planner Maker"
      toolSubtitle="Customize schedule hours, dates, task modules & print styles"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <DailyPlannerCanvas
          settings={plannerSettings}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}

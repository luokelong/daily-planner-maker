import React from 'react';
import type {
  DailyPlannerSettings,
  HostTier,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black-and-white minimalist layout for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#71717A]'],
  },
  {
    id: 'warm-boho',
    name: 'Warm Boho',
    description: 'Soft ivory paper with terracotta accents and espresso ink',
    isPro: true,
    swatchClasses: ['bg-[#FAF6F1]', 'bg-[#B85D43]', 'bg-[#3A2A22]'],
  },
  {
    id: 'classic-navy',
    name: 'Classic Navy',
    description: 'Editorial navy serif headers with refined brass hairlines',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1B365D]', 'bg-[#A6864B]'],
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    description: 'Mist-ivory sheet with forest sage ink and eucalyptus accents',
    isPro: true,
    swatchClasses: ['bg-[#F7F9F6]', 'bg-[#2B4638]', 'bg-[#6F8E7D]'],
  },
];

interface ThemeVectorPalette {
  pageFill: string;
  headingFill: string;
  accentFill: string;
  subtitleFill: string;
  labelFill: string;
  mutedFill: string;
  strongRuleStroke: string;
  accentRuleStroke: string;
  lineStroke: string;
  subtleLineStroke: string;
  checkboxStroke: string;
  dotFill: string;
  pillFill: string;
  titleFont: string;
  sectionFont: string;
  bodyFont: string;
  metaFont: string;
}

const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    headingFill: '#111111',
    accentFill: '#111111',
    subtitleFill: '#52525B',
    labelFill: '#27272A',
    mutedFill: '#71717A',
    strongRuleStroke: '#18181B',
    accentRuleStroke: '#27272A',
    lineStroke: '#D4D4D8',
    subtleLineStroke: '#E4E4E7',
    checkboxStroke: '#52525B',
    dotFill: '#A1A1AA',
    pillFill: '#F4F4F5',
    titleFont: '"Helvetica", Arial, sans-serif',
    sectionFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
  'warm-boho': {
    pageFill: '#FAF6F1',
    headingFill: '#3A2A22',
    accentFill: '#B85D43',
    subtitleFill: '#7D6356',
    labelFill: '#4E3A30',
    mutedFill: '#8E7568',
    strongRuleStroke: '#B85D43',
    accentRuleStroke: '#C97B63',
    lineStroke: '#E0D2C4',
    subtleLineStroke: '#EAE0D5',
    checkboxStroke: '#B85D43',
    dotFill: '#C5A996',
    pillFill: '#F2E8DD',
    titleFont: '"Helvetica", Arial, sans-serif',
    sectionFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
  'classic-navy': {
    pageFill: '#FFFFFF',
    headingFill: '#1B365D',
    accentFill: '#A6864B',
    subtitleFill: '#4B607D',
    labelFill: '#1B365D',
    mutedFill: '#647791',
    strongRuleStroke: '#1B365D',
    accentRuleStroke: '#A6864B',
    lineStroke: '#D3DCE6',
    subtleLineStroke: '#E4EAF0',
    checkboxStroke: '#4B607D',
    dotFill: '#98A8BD',
    pillFill: '#F2F5F9',
    titleFont: '"Times", Georgia, serif',
    sectionFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'botanical-sage': {
    pageFill: '#F7F9F6',
    headingFill: '#2B4638',
    accentFill: '#557A67',
    subtitleFill: '#556B5E',
    labelFill: '#2B4638',
    mutedFill: '#6D8276',
    strongRuleStroke: '#2B4638',
    accentRuleStroke: '#7B9B8A',
    lineStroke: '#D1DDD5',
    subtleLineStroke: '#E1EAE4',
    checkboxStroke: '#557A67',
    dotFill: '#9BB1A4',
    pillFill: '#EBF1EC',
    titleFont: '"Times", Georgia, serif',
    sectionFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
};

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function parseIsoDateLocal(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    ) {
      return date;
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(base: Date, offset: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
}

function formatFullDate(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatShortDate(date: Date): string {
  return `${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
}

function formatTimeSlot(
  hour24: number,
  minute: number,
  format: '12h' | '24h'
): string {
  const minStr = minute === 0 ? '00' : String(minute).padStart(2, '0');
  if (format === '24h') {
    return `${String(hour24).padStart(2, '0')}:${minStr}`;
  }
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return minute === 0 ? `${hour12}:00 ${suffix}` : `${hour12}:${minStr}`;
}

interface TimeSlotItem {
  hour: number;
  minute: number;
  isHalfHour: boolean;
  label: string;
}

function buildTimeSlots(
  startHour: number,
  endHour: number,
  interval: 30 | 60,
  format: '12h' | '24h'
): TimeSlotItem[] {
  const slots: TimeSlotItem[] = [];
  for (let h = startHour; h <= endHour; h += 1) {
    slots.push({
      hour: h,
      minute: 0,
      isHalfHour: false,
      label: formatTimeSlot(h, 0, format),
    });
    if (interval === 30 && h < endHour) {
      slots.push({
        hour: h,
        minute: 30,
        isHalfHour: true,
        label: formatTimeSlot(h, 30, format),
      });
    }
  }
  return slots;
}

interface RightModuleSlot {
  id:
    | 'priorities'
    | 'todo'
    | 'water'
    | 'meals'
    | 'mood'
    | 'notes'
    | 'gratitude';
  y: number;
  height: number;
}

function computeRightColumnLayout(
  bodyTopY: number,
  bodyH: number,
  settings: DailyPlannerSettings
): RightModuleSlot[] {
  const activeFixed: {
    id: RightModuleSlot['id'];
    height: number;
    order: number;
  }[] = [{ id: 'priorities', height: 86, order: 0 }];

  if (settings.showWaterTracker) {
    activeFixed.push({ id: 'water', height: 46, order: 2 });
  }
  if (settings.showMeals) {
    activeFixed.push({ id: 'meals', height: 92, order: 3 });
  }
  if (settings.showMood) {
    activeFixed.push({ id: 'mood', height: 46, order: 4 });
  }
  if (settings.showGratitude) {
    activeFixed.push({ id: 'gratitude', height: 64, order: 6 });
  }

  const totalModules =
    activeFixed.length + 1 + (settings.showNotes ? 1 : 0); // +1 for always-on To-Do
  const moduleGap = totalModules >= 6 ? 11 : totalModules >= 4 ? 14 : 18;
  const fixedSum = activeFixed.reduce((sum, item) => sum + item.height, 0);
  const totalGaps = Math.max(0, totalModules - 1) * moduleGap;
  const flexPool = Math.max(120, bodyH - fixedSum - totalGaps);

  let todoH = flexPool;
  let notesH = 0;

  if (settings.showNotes) {
    const todoShare = totalModules >= 6 ? 0.54 : 0.52;
    todoH = Math.round(flexPool * todoShare);
    notesH = flexPool - todoH;
  }

  const ordered: { id: RightModuleSlot['id']; height: number; order: number }[] = [
    ...activeFixed,
    { id: 'todo' as const, height: todoH, order: 1 },
    ...(settings.showNotes
      ? [{ id: 'notes' as const, height: notesH, order: 5 }]
      : []),
  ];
  ordered.sort((a, b) => a.order - b.order);

  const slots: RightModuleSlot[] = [];
  let cursorY = bodyTopY;
  for (const mod of ordered) {
    slots.push({ id: mod.id, y: cursorY, height: mod.height });
    cursorY += mod.height + moduleGap;
  }
  return slots;
}

function renderSectionHeader(
  x: number,
  y: number,
  width: number,
  label: string,
  palette: ThemeVectorPalette,
  rightCaption?: string
) {
  return (
    <g>
      <text
        x={x}
        y={y + 9}
        fill={palette.headingFill}
        fontFamily={palette.sectionFont}
        fontSize={8.5}
        fontWeight={700}
        letterSpacing={1.1}
        dominantBaseline="alphabetic"
      >
        {label.toUpperCase()}
      </text>
      {rightCaption ? (
        <text
          x={x + width}
          y={y + 9}
          fill={palette.mutedFill}
          fontFamily={palette.bodyFont}
          fontSize={7.2}
          fontWeight={400}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {rightCaption}
        </text>
      ) : null}
      <line
        x1={x}
        y1={y + 14.5}
        x2={x + width}
        y2={y + 14.5}
        stroke={palette.accentRuleStroke}
        strokeWidth={0.75}
      />
    </g>
  );
}

function renderMoodFace(
  cx: number,
  cy: number,
  moodIndex: number,
  stroke: string
) {
  const r = 7.4;
  let mouthPath = '';
  switch (moodIndex) {
    case 0: // Radiant smile
      mouthPath = `M ${cx - 3.3} ${cy + 1.1} Q ${cx} ${cy + 4.8} ${cx + 3.3} ${cy + 1.1}`;
      break;
    case 1: // Gentle smile
      mouthPath = `M ${cx - 2.9} ${cy + 1.5} Q ${cx} ${cy + 3.6} ${cx + 2.9} ${cy + 1.5}`;
      break;
    case 2: // Neutral
      mouthPath = `M ${cx - 2.7} ${cy + 2.2} L ${cx + 2.7} ${cy + 2.2}`;
      break;
    case 3: // Low / tired
      mouthPath = `M ${cx - 2.8} ${cy + 3.0} Q ${cx} ${cy + 1.3} ${cx + 2.8} ${cy + 3.0}`;
      break;
    default: // Stressed / frown
      mouthPath = `M ${cx - 3.1} ${cy + 3.6} Q ${cx} ${cy + 0.6} ${cx + 3.1} ${cy + 3.6}`;
      break;
  }

  return (
    <g key={moodIndex}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth={0.85}
      />
      <circle cx={cx - 2.3} cy={cy - 1.7} r={0.85} fill={stroke} />
      <circle cx={cx + 2.3} cy={cy - 1.7} r={0.85} fill={stroke} />
      <path
        d={mouthPath}
        fill="none"
        stroke={stroke}
        strokeWidth={0.85}
        strokeLinecap="round"
      />
    </g>
  );
}

function renderWaterDroplet(cx: number, cy: number, stroke: string) {
  return (
    <path
      key={`${cx}-${cy}`}
      d={`M ${cx} ${cy - 7.6} C ${cx + 1.6} ${cy - 4.2} ${cx + 5.6} ${cy + 0.4} ${cx + 5.6} ${cy + 3.2} A 5.6 5.6 0 1 1 ${cx - 5.6} ${cy + 3.2} C ${cx - 5.6} ${cy + 0.4} ${cx - 1.6} ${cy - 4.2} ${cx} ${cy - 7.6} Z`}
      fill="none"
      stroke={stroke}
      strokeWidth={0.95}
      strokeLinejoin="round"
    />
  );
}

export interface DailyPlannerCanvasProps {
  settings: DailyPlannerSettings;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function DailyPlannerCanvas({
  settings,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: DailyPlannerCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  const pageCount = settings.dateMode === 'dated' ? settings.dayCount : 1;
  const baseDate = parseIsoDateLocal(settings.startDate);
  const pageDates = Array.from({ length: pageCount }, (_, i) =>
    addDays(baseDate, i)
  );

  const displayTitle = clampText(settings.title || 'Daily Planner', 42);
  const displaySubtitle = clampText(settings.subtitle, 60);
  const titleFontSize =
    displayTitle.length > 30 ? 17.5 : displayTitle.length > 21 ? 19.5 : 22;

  const timeSlots = buildTimeSlots(
    settings.startHour,
    settings.endHour,
    settings.timeInterval,
    settings.timeFormat
  );

  // Shared vertical zones
  const headerH = 64;
  const footerReserve = 26;
  const bodyTopY = innerY + headerH + 14;
  const bodyBottomY = innerY + innerH - footerReserve;
  const bodyH = bodyBottomY - bodyTopY;

  // Two-column split
  const colGap = 24;
  const leftColW = Math.round(innerW * 0.5);
  const rightColX = innerX + leftColW + colGap;
  const rightColW = innerW - leftColW - colGap;
  const dividerX = innerX + leftColW + colGap / 2;

  // Schedule slot geometry
  const scheduleGridTopY = bodyTopY + 20;
  const scheduleGridH = bodyBottomY - scheduleGridTopY;
  const slotRowH = scheduleGridH / Math.max(1, timeSlots.length);
  const timeFontSize =
    slotRowH < 17 ? 6.8 : slotRowH < 21 ? 7.6 : 8.4;
  const timeLabelColW = settings.timeFormat === '12h' ? 44 : 33;

  // Right-column proportional layout
  const rightModules = computeRightColumnLayout(bodyTopY, bodyH, settings);

  const footerRuleY = innerY + innerH - 18;
  const footerTextY = innerY + innerH - 6;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const dateRangeFooterLabel =
    settings.dateMode === 'dated'
      ? pageCount > 1
        ? `${formatShortDate(pageDates[0])} – ${formatShortDate(
            pageDates[pageCount - 1]
          )}, ${pageDates[pageCount - 1].getFullYear()}`
        : formatFullDate(pageDates[0])
      : `${paper.shortLabel} · Daily Schedule`;

  return (
    <>
      {pageDates.map((pageDate, pageIndex) => {
        const pageNumber = pageIndex + 1;
        const weekdayName = WEEKDAY_NAMES[pageDate.getDay()];
        const fullDateLabel = formatFullDate(pageDate);

        return (
          <div
            key={`${paper.id}-${settings.dateMode}-${pageNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={
                settings.dateMode === 'dated'
                  ? `${displayTitle} - ${weekdayName}, ${fullDateLabel} (Page ${pageNumber} of ${pageCount})`
                  : `${displayTitle} - Undated Daily Planner`
              }
            >
              {/* Full-bleed flat sheet background */}
              <rect
                x={0}
                y={0}
                width={widthPt}
                height={heightPt}
                fill={palette.pageFill}
              />

              {/* Theme-specific minimalist top accent */}
              {themeId === 'warm-boho' ? (
                <rect
                  x={innerX}
                  y={innerY}
                  width={innerW}
                  height={4}
                  rx={1.5}
                  fill={palette.accentFill}
                />
              ) : null}

              {themeId === 'classic-navy' ? (
                <g>
                  <line
                    x1={innerX}
                    y1={innerY}
                    x2={innerX + innerW}
                    y2={innerY}
                    stroke={palette.strongRuleStroke}
                    strokeWidth={1.5}
                  />
                  <line
                    x1={innerX}
                    y1={innerY + 3.2}
                    x2={innerX + innerW}
                    y2={innerY + 3.2}
                    stroke={palette.accentRuleStroke}
                    strokeWidth={0.6}
                  />
                </g>
              ) : null}

              {themeId === 'botanical-sage' ? (
                <g>
                  <line
                    x1={innerX}
                    y1={innerY + 2}
                    x2={innerX + innerW - 36}
                    y2={innerY + 2}
                    stroke={palette.accentRuleStroke}
                    strokeWidth={0.7}
                  />
                  {/* Minimalist geometric botanical sprig */}
                  <path
                    d={`M ${innerX + innerW - 30} ${innerY + 2} Q ${innerX + innerW - 16} ${innerY + 2} ${innerX + innerW} ${innerY + 2}`}
                    fill="none"
                    stroke={palette.headingFill}
                    strokeWidth={0.8}
                  />
                  <ellipse
                    cx={innerX + innerW - 21}
                    cy={innerY - 1.2}
                    rx={4.5}
                    ry={2}
                    transform={`rotate(-22 ${innerX + innerW - 21} ${innerY - 1.2})`}
                    fill={palette.accentFill}
                  />
                  <ellipse
                    cx={innerX + innerW - 12}
                    cy={innerY + 5.2}
                    rx={4.5}
                    ry={2}
                    transform={`rotate(22 ${innerX + innerW - 12} ${innerY + 5.2})`}
                    fill={palette.accentRuleStroke}
                  />
                  <ellipse
                    cx={innerX + innerW - 5}
                    cy={innerY - 0.8}
                    rx={3.6}
                    ry={1.7}
                    transform={`rotate(-18 ${innerX + innerW - 5} ${innerY - 0.8})`}
                    fill={palette.headingFill}
                  />
                </g>
              ) : null}

              {/* Header Zone */}
              <g>
                {/* Left Header: Title & Optional Subtitle */}
                <text
                  x={innerX}
                  y={innerY + (displaySubtitle ? 31 : 38)}
                  fill={palette.headingFill}
                  fontFamily={palette.titleFont}
                  fontSize={titleFontSize}
                  fontWeight={700}
                  dominantBaseline="alphabetic"
                >
                  {displayTitle}
                </text>

                {displaySubtitle ? (
                  <text
                    x={innerX}
                    y={innerY + 48}
                    fill={palette.subtitleFill}
                    fontFamily={palette.bodyFont}
                    fontSize={9.2}
                    fontWeight={400}
                    dominantBaseline="alphabetic"
                  >
                    {displaySubtitle}
                  </text>
                ) : null}

                {/* Right Header: Undated writable date + weekday circles OR Dated Day */}
                {settings.dateMode === 'undated' ? (
                  <g>
                    <text
                      x={innerX + innerW - 122}
                      y={innerY + 26}
                      fill={palette.mutedFill}
                      fontFamily={palette.bodyFont}
                      fontSize={7.5}
                      fontWeight={700}
                      letterSpacing={1.1}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      DATE
                    </text>
                    <line
                      x1={innerX + innerW - 116}
                      y1={innerY + 27}
                      x2={innerX + innerW}
                      y2={innerY + 27}
                      stroke={palette.strongRuleStroke}
                      strokeWidth={0.75}
                    />

                    {/* Weekday Circle Selector (M T W T F S S) */}
                    {WEEKDAY_INITIALS.map((dayLetter, idx) => {
                      const cx = innerX + innerW - (6 - idx) * 19 - 7.5;
                      const cy = innerY + 45.5;
                      return (
                        <g key={`${dayLetter}-${idx}`}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={7.2}
                            fill="none"
                            stroke={palette.lineStroke}
                            strokeWidth={0.85}
                          />
                          <text
                            x={cx}
                            y={cy + 2.6}
                            fill={palette.mutedFill}
                            fontFamily={palette.bodyFont}
                            fontSize={7.2}
                            fontWeight={600}
                            textAnchor="middle"
                            dominantBaseline="alphabetic"
                          >
                            {dayLetter}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                ) : (
                  <g>
                    <text
                      x={innerX + innerW}
                      y={innerY + 25}
                      fill={palette.accentFill}
                      fontFamily={palette.sectionFont}
                      fontSize={9.5}
                      fontWeight={700}
                      letterSpacing={1.5}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      {weekdayName.toUpperCase()}
                    </text>
                    <text
                      x={innerX + innerW}
                      y={innerY + 44}
                      fill={palette.headingFill}
                      fontFamily={palette.titleFont}
                      fontSize={13.5}
                      fontWeight={700}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      {fullDateLabel}
                    </text>
                    {pageCount > 1 ? (
                      <text
                        x={innerX + innerW}
                        y={innerY + 56}
                        fill={palette.mutedFill}
                        fontFamily={palette.bodyFont}
                        fontSize={7.3}
                        fontWeight={400}
                        textAnchor="end"
                        dominantBaseline="alphabetic"
                      >
                        {`Day ${pageNumber} of ${pageCount}`}
                      </text>
                    ) : null}
                  </g>
                )}

                {/* Bottom Header Divider */}
                <line
                  x1={innerX}
                  y1={innerY + headerH}
                  x2={innerX + innerW}
                  y2={innerY + headerH}
                  stroke={palette.strongRuleStroke}
                  strokeWidth={0.9}
                />
              </g>

              {/* Whisper-thin Vertical Column Separator */}
              <line
                x1={dividerX}
                y1={bodyTopY}
                x2={dividerX}
                y2={bodyBottomY}
                stroke={palette.subtleLineStroke}
                strokeWidth={0.6}
              />

              {/* LEFT COLUMN: Daily Time-Blocking Schedule */}
              <g>
                {renderSectionHeader(
                  innerX,
                  bodyTopY,
                  leftColW,
                  'Daily Schedule',
                  palette,
                  settings.timeInterval === 30 ? '30-min blocks' : 'Hourly blocks'
                )}

                {timeSlots.map((slot, idx) => {
                  const rowTop = scheduleGridTopY + idx * slotRowH;
                  const rowBottom = rowTop + slotRowH;
                  const labelBaselineY =
                    rowTop + Math.min(slotRowH * 0.62, slotRowH - 4.5);

                  return (
                    <g key={`${slot.hour}-${slot.minute}`}>
                      <text
                        x={innerX + timeLabelColW - 6}
                        y={labelBaselineY}
                        fill={slot.isHalfHour ? palette.mutedFill : palette.labelFill}
                        fontFamily={palette.bodyFont}
                        fontSize={
                          slot.isHalfHour
                            ? Math.max(6.4, timeFontSize - 0.9)
                            : timeFontSize
                        }
                        fontWeight={slot.isHalfHour ? 400 : 600}
                        textAnchor="end"
                        dominantBaseline="alphabetic"
                      >
                        {slot.label}
                      </text>

                      {/* Small subtle tick mark on full hours */}
                      {!slot.isHalfHour ? (
                        <circle
                          cx={innerX + timeLabelColW - 1.5}
                          cy={labelBaselineY - 2.6}
                          r={1.1}
                          fill={palette.accentRuleStroke}
                        />
                      ) : null}

                      {/* Horizontal writing line */}
                      <line
                        x1={innerX + timeLabelColW + 3}
                        y1={rowBottom}
                        x2={innerX + leftColW}
                        y2={rowBottom}
                        stroke={
                          slot.isHalfHour
                            ? palette.subtleLineStroke
                            : palette.lineStroke
                        }
                        strokeWidth={slot.isHalfHour ? 0.55 : 0.65}
                        strokeDasharray={slot.isHalfHour ? '2 2.5' : undefined}
                      />
                    </g>
                  );
                })}
              </g>

              {/* RIGHT COLUMN: Modular Priorities, Tasks, Wellness & Notes */}
              <g>
                {rightModules.map((mod) => {
                  if (mod.id === 'priorities') {
                    const bodyStart = mod.y + 20;
                    const rowH = (mod.height - 20) / 3;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'Top 3 Priorities',
                          palette,
                          'Must-do today'
                        )}
                        {[1, 2, 3].map((num, i) => {
                          const lineY = bodyStart + (i + 1) * rowH;
                          const badgeCy = lineY - 7;
                          return (
                            <g key={num}>
                              <circle
                                cx={rightColX + 7}
                                cy={badgeCy}
                                r={6.4}
                                fill={
                                  themeId === 'ink-saver'
                                    ? 'none'
                                    : palette.pillFill
                                }
                                stroke={palette.accentRuleStroke}
                                strokeWidth={0.75}
                              />
                              <text
                                x={rightColX + 7}
                                y={badgeCy + 2.5}
                                fill={palette.headingFill}
                                fontFamily={palette.bodyFont}
                                fontSize={7.4}
                                fontWeight={700}
                                textAnchor="middle"
                                dominantBaseline="alphabetic"
                              >
                                {num}
                              </text>
                              <line
                                x1={rightColX + 19}
                                y1={lineY}
                                x2={rightColX + rightColW}
                                y2={lineY}
                                stroke={palette.lineStroke}
                                strokeWidth={0.7}
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  }

                  if (mod.id === 'todo') {
                    const bodyStart = mod.y + 19;
                    const availH = Math.max(40, mod.height - 19);
                    const rowCount = Math.max(4, Math.floor(availH / 20.5));
                    const rowH = availH / rowCount;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'To-Do List',
                          palette
                        )}
                        {Array.from({ length: rowCount }, (_, i) => {
                          const lineY = bodyStart + (i + 1) * rowH;
                          const boxSize = 8.4;
                          const boxY = lineY - boxSize - 1.5;
                          return (
                            <g key={i}>
                              <rect
                                x={rightColX + 1}
                                y={boxY}
                                width={boxSize}
                                height={boxSize}
                                rx={1.6}
                                fill="none"
                                stroke={palette.checkboxStroke}
                                strokeWidth={0.85}
                              />
                              <line
                                x1={rightColX + 16}
                                y1={lineY}
                                x2={rightColX + rightColW}
                                y2={lineY}
                                stroke={palette.lineStroke}
                                strokeWidth={0.65}
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  }

                  if (mod.id === 'water') {
                    const dropletCy = mod.y + 32;
                    const cupCount = 8;
                    const step = rightColW / cupCount;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'Hydration',
                          palette,
                          '8 glasses'
                        )}
                        {Array.from({ length: cupCount }, (_, i) => {
                          const cx = rightColX + step * (i + 0.5);
                          return renderWaterDroplet(
                            cx,
                            dropletCy,
                            palette.checkboxStroke
                          );
                        })}
                      </g>
                    );
                  }

                  if (mod.id === 'meals') {
                    const mealLabels = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
                    const bodyStart = mod.y + 19;
                    const rowH = (mod.height - 19) / mealLabels.length;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'Meals',
                          palette
                        )}
                        {mealLabels.map((meal, i) => {
                          const lineY = bodyStart + (i + 1) * rowH;
                          return (
                            <g key={meal}>
                              <text
                                x={rightColX}
                                y={lineY - 2.5}
                                fill={palette.mutedFill}
                                fontFamily={palette.bodyFont}
                                fontSize={7.5}
                                fontWeight={600}
                                dominantBaseline="alphabetic"
                              >
                                {meal}
                              </text>
                              <line
                                x1={rightColX + 46}
                                y1={lineY}
                                x2={rightColX + rightColW}
                                y2={lineY}
                                stroke={palette.lineStroke}
                                strokeWidth={0.65}
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  }

                  if (mod.id === 'mood') {
                    const rowCy = mod.y + 32;
                    const energyStartX = rightColX + rightColW - 60;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'Mood & Energy',
                          palette
                        )}
                        {[0, 1, 2, 3, 4].map((mIdx) =>
                          renderMoodFace(
                            rightColX + 10 + mIdx * 23,
                            rowCy,
                            mIdx,
                            palette.checkboxStroke
                          )
                        )}
                        <text
                          x={energyStartX - 8}
                          y={rowCy + 2.6}
                          fill={palette.mutedFill}
                          fontFamily={palette.bodyFont}
                          fontSize={7.2}
                          fontWeight={600}
                          textAnchor="end"
                          dominantBaseline="alphabetic"
                        >
                          ENERGY
                        </text>
                        {[0, 1, 2, 3, 4].map((eIdx) => (
                          <circle
                            key={eIdx}
                            cx={energyStartX + eIdx * 13.5}
                            cy={rowCy}
                            r={4.2}
                            fill="none"
                            stroke={palette.checkboxStroke}
                            strokeWidth={0.85}
                          />
                        ))}
                      </g>
                    );
                  }

                  if (mod.id === 'notes') {
                    const bodyStart = mod.y + 19;
                    const availH = Math.max(36, mod.height - 19);
                    if (settings.notesStyle === 'dot-grid') {
                      const pitch = 13.5;
                      const cols = Math.floor((rightColW - 4) / pitch);
                      const rows = Math.max(2, Math.floor((availH - 4) / pitch));
                      const startX =
                        rightColX + (rightColW - cols * pitch) / 2;
                      const startY = bodyStart + 10;
                      const dots: React.ReactNode[] = [];
                      for (let r = 0; r <= rows; r += 1) {
                        const dy = startY + r * pitch;
                        if (dy > mod.y + mod.height - 2) break;
                        for (let c = 0; c <= cols; c += 1) {
                          const dx = startX + c * pitch;
                          dots.push(
                            <circle
                              key={`${r}-${c}`}
                              cx={dx}
                              cy={dy}
                              r={0.85}
                              fill={palette.dotFill}
                            />
                          );
                        }
                      }
                      return (
                        <g key={mod.id}>
                          {renderSectionHeader(
                            rightColX,
                            mod.y,
                            rightColW,
                            'Notes & Ideas',
                            palette,
                            'Dot grid'
                          )}
                          {dots}
                        </g>
                      );
                    }

                    const lineCount = Math.max(2, Math.floor(availH / 19.5));
                    const lineStep = availH / lineCount;
                    return (
                      <g key={mod.id}>
                        {renderSectionHeader(
                          rightColX,
                          mod.y,
                          rightColW,
                          'Notes & Ideas',
                          palette,
                          'Ruled'
                        )}
                        {Array.from({ length: lineCount }, (_, i) => {
                          const lineY = bodyStart + (i + 1) * lineStep;
                          return (
                            <line
                              key={i}
                              x1={rightColX}
                              y1={lineY}
                              x2={rightColX + rightColW}
                              y2={lineY}
                              stroke={palette.lineStroke}
                              strokeWidth={0.65}
                            />
                          );
                        })}
                      </g>
                    );
                  }

                  // Gratitude / Reflection
                  const prompts = ["Today's Win", 'Grateful For'];
                  const bodyStart = mod.y + 19;
                  const rowH = (mod.height - 19) / prompts.length;
                  return (
                    <g key={mod.id}>
                      {renderSectionHeader(
                        rightColX,
                        mod.y,
                        rightColW,
                        'Evening Reflection',
                        palette
                      )}
                      {prompts.map((prompt, i) => {
                        const lineY = bodyStart + (i + 1) * rowH;
                        return (
                          <g key={prompt}>
                            <text
                              x={rightColX}
                              y={lineY - 2.5}
                              fill={palette.mutedFill}
                              fontFamily={palette.bodyFont}
                              fontSize={7.5}
                              fontWeight={600}
                              dominantBaseline="alphabetic"
                            >
                              {prompt}
                            </text>
                            <line
                              x1={rightColX + 58}
                              y1={lineY}
                              x2={rightColX + rightColW}
                              y2={lineY}
                              stroke={palette.lineStroke}
                              strokeWidth={0.65}
                            />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>

              {/* Footer Hairline & Metadata */}
              <line
                x1={innerX}
                y1={footerRuleY}
                x2={innerX + innerW}
                y2={footerRuleY}
                stroke={palette.subtleLineStroke}
                strokeWidth={0.6}
              />

              <text
                x={innerX}
                y={footerTextY}
                fill={palette.mutedFill}
                fontFamily={palette.metaFont}
                fontSize={7.6}
                dominantBaseline="alphabetic"
              >
                {dateRangeFooterLabel}
              </text>

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerTextY}
                  fill="#999999"
                  fontFamily={palette.bodyFont}
                  fontSize={7.8}
                  fontWeight={400}
                  letterSpacing={0.4}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              <text
                x={innerX + innerW}
                y={footerTextY}
                fill={palette.labelFill}
                fontFamily={palette.metaFont}
                fontSize={7.6}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {pageCount > 1
                  ? `Page ${pageNumber} of ${pageCount}`
                  : settings.dateMode === 'dated'
                    ? 'Single Day Sheet'
                    : 'Undated Sheet'}
              </text>
            </svg>
          </div>
        );
      })}
    </>
  );
}

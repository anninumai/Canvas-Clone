import { useMemo } from 'react';
import { Camera, DreamPeriod, MONTH_SPACING, TIMELINE_OFFSET_X, TIMELINE_OFFSET_Y, monthIndexToCanvas, dateToMonthIndex } from '@/lib/types';

interface TimelineOverlayProps {
  camera: Camera;
  viewportWidth: number;
  viewportHeight: number;
  activePeriod: DreamPeriod | null;
  visible: boolean;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getMonthLabel(mi: number): string {
  const m = ((mi % 12) + 12) % 12;
  return MONTH_NAMES[m];
}

function getYearFromMi(mi: number): number {
  return 2026 + Math.floor(mi / 12);
}

export function TimelineOverlay({ camera, viewportWidth, viewportHeight, activePeriod, visible }: TimelineOverlayProps) {
  const markers = useMemo(() => {
    if (!visible) return { monthMarkers: [], dayMarkers: [], lineStart: { x: 0, y: 0 }, lineEnd: { x: 0, y: 0 }, periodLine: null, periodTitle: null, yearLabel: null };

    const canvasLeft = -camera.x / camera.zoom;
    const canvasTop = -camera.y / camera.zoom;
    const canvasRight = canvasLeft + viewportWidth / camera.zoom;
    const canvasBottom = canvasTop + viewportHeight / camera.zoom;

    const miMinFromX = (canvasLeft - TIMELINE_OFFSET_X) / MONTH_SPACING;
    const miMaxFromX = (canvasRight - TIMELINE_OFFSET_X) / MONTH_SPACING;
    const miMinFromY = (TIMELINE_OFFSET_Y - canvasBottom) / MONTH_SPACING;
    const miMaxFromY = (TIMELINE_OFFSET_Y - canvasTop) / MONTH_SPACING;

    const miMin = Math.floor(Math.max(miMinFromX, miMinFromY)) - 1;
    const miMax = Math.ceil(Math.min(miMaxFromX, miMaxFromY)) + 1;

    const showDays = camera.zoom >= 1.5;
    const showYearsOnly = camera.zoom < 0.25;

    const monthMarkers: { x: number; y: number; label: string; isYear: boolean; size: number }[] = [];

    if (showYearsOnly) {
      const startYear = Math.floor(miMin / 12);
      const endYear = Math.ceil(miMax / 12);
      for (let y = startYear; y <= endYear; y++) {
        const mi = y * 12;
        const pos = monthIndexToCanvas(mi);
        monthMarkers.push({ ...pos, label: String(2026 + y), isYear: true, size: 12 });
      }
    } else {
      for (let mi = miMin; mi <= miMax; mi++) {
        const pos = monthIndexToCanvas(mi);
        const isJan = ((mi % 12) + 12) % 12 === 0;
        monthMarkers.push({
          ...pos,
          label: isJan ? String(getYearFromMi(mi)) : getMonthLabel(mi),
          isYear: isJan,
          size: isJan ? 7 : 5,
        });
      }
    }

    const dayMarkers: { x: number; y: number; label: string; isFirst: boolean }[] = [];
    if (showDays) {
      for (let mi = miMin; mi <= miMax; mi++) {
        const year = getYearFromMi(mi);
        const month = ((mi % 12) + 12) % 12;
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        for (let d = 1; d < daysInMonth; d++) {
          const dayMi = mi + d / daysInMonth;
          const pos = monthIndexToCanvas(dayMi);
          if (pos.x >= canvasLeft - 50 && pos.x <= canvasRight + 50 && pos.y >= canvasTop - 50 && pos.y <= canvasBottom + 50) {
            dayMarkers.push({ ...pos, label: String(d + 1), isFirst: false });
          }
        }
      }
    }

    const lineStart = monthIndexToCanvas(miMin - 2);
    const lineEnd = monthIndexToCanvas(miMax + 2);

    let periodLine: { startX: number; startY: number; endX: number; endY: number } | null = null;
    let periodTitle: { x: number; y: number; text: string } | null = null;

    if (activePeriod) {
      const pStartMi = dateToMonthIndex(activePeriod.startYear, activePeriod.startMonth);
      const pEndMi = dateToMonthIndex(activePeriod.endYear, activePeriod.endMonth, activePeriod.endDay);
      const pStart = monthIndexToCanvas(pStartMi);
      const pEnd = monthIndexToCanvas(pEndMi);
      periodLine = { startX: pStart.x, startY: pStart.y, endX: pEnd.x, endY: pEnd.y };
      periodTitle = { x: pEnd.x + 20, y: pEnd.y - 5, text: activePeriod.title };
    }

    return { monthMarkers, dayMarkers, lineStart, lineEnd, periodLine, periodTitle };
  }, [camera, viewportWidth, viewportHeight, activePeriod, visible]);

  if (!visible) return null;

  const { monthMarkers, dayMarkers, lineStart, lineEnd, periodLine, periodTitle } = markers;

  const lineDx = lineEnd.x - lineStart.x;
  const lineDy = lineEnd.y - lineStart.y;
  const lineLength = Math.sqrt(lineDx * lineDx + lineDy * lineDy);
  const lineAngle = Math.atan2(lineDy, lineDx);

  return (
    <>
      <div className="pointer-events-none" style={{ zIndex: 0 }}>
        <div
          className="absolute"
          style={{
            left: lineStart.x,
            top: lineStart.y,
            width: lineLength,
            height: Math.max(1, 1 / camera.zoom),
            background: '#e5e7eb',
            transformOrigin: '0 0',
            transform: `rotate(${lineAngle}rad)`,
          }}
        />

        {periodLine && (() => {
          const pdx = periodLine.endX - periodLine.startX;
          const pdy = periodLine.endY - periodLine.startY;
          const pLen = Math.sqrt(pdx * pdx + pdy * pdy);
          return (
            <div
              className="absolute"
              style={{
                left: periodLine.startX,
                top: periodLine.startY,
                width: pLen,
                height: Math.max(2, 2 / camera.zoom),
                background: '#9ca3af',
                transformOrigin: '0 0',
                transform: `rotate(${lineAngle}rad)`,
              }}
            />
          );
        })()}

        {dayMarkers.map((d, i) => (
          <div
            key={`day-${i}`}
            className="absolute flex flex-col items-center"
            style={{
              left: d.x,
              top: d.y,
              transform: `translate(-50%, -50%) scale(${1 / camera.zoom})`,
            }}
          >
            <div className="w-2 h-2 rounded-full bg-gray-200" />
            <span className="whitespace-nowrap mt-0.5 text-[9px] text-gray-400">{d.label}</span>
          </div>
        ))}

        {monthMarkers.map((m, i) => (
          <div
            key={`month-${i}`}
            className="absolute flex flex-col items-center"
            style={{
              left: m.x,
              top: m.y,
              transform: `translate(-50%, -50%) scale(${1 / camera.zoom})`,
            }}
          >
            <div
              className={`rounded-full ${m.isYear ? 'bg-gray-400' : 'bg-gray-300'}`}
              style={{ width: m.isYear ? 10 : 8, height: m.isYear ? 10 : 8 }}
            />
            <span
              className={`whitespace-nowrap mt-1 ${m.isYear ? 'text-sm font-bold text-gray-600' : 'text-xs text-gray-400'}`}
            >
              {m.label}
            </span>
          </div>
        ))}

        {periodTitle && (
          <div
            className="absolute whitespace-nowrap text-sm font-medium text-gray-500"
            style={{
              left: periodTitle.x,
              top: periodTitle.y,
              transform: `scale(${1 / camera.zoom})`,
              transformOrigin: 'left center',
            }}
          >
            {periodTitle.text}
          </div>
        )}
      </div>
    </>
  );
}

import { useState } from 'react';
import { DreamPeriod } from '@/lib/types';
import { Calendar, Plus, Trash2, X, ChevronDown } from 'lucide-react';

interface TimelineControlsProps {
  visible: boolean;
  periods: DreamPeriod[];
  activePeriodId: string | null;
  onToggleVisible: () => void;
  onAddPeriod: (period: DreamPeriod) => void;
  onUpdatePeriod: (id: string, updates: Partial<DreamPeriod>) => void;
  onDeletePeriod: (id: string) => void;
  onSetActivePeriod: (id: string | null) => void;
  onNavigateToPeriod: (period: DreamPeriod) => void;
}

const MONTH_OPTIONS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const YEAR_OPTIONS = Array.from({ length: 20 }, (_, i) => 2020 + i);

export function TimelineControls({
  visible, periods, activePeriodId,
  onToggleVisible, onAddPeriod, onUpdatePeriod, onDeletePeriod, onSetActivePeriod, onNavigateToPeriod,
}: TimelineControlsProps) {
  const [showPanel, setShowPanel] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleAddPeriod = () => {
    const now = new Date();
    const newPeriod: DreamPeriod = {
      id: Math.random().toString(36).substring(7),
      startYear: now.getFullYear(),
      startMonth: now.getMonth(),
      endYear: now.getFullYear(),
      endMonth: Math.min(now.getMonth() + 3, 11),
      endDay: 1,
      title: 'New Dream',
    };
    onAddPeriod(newPeriod);
    setEditingId(newPeriod.id);
  };

  const activePeriod = periods.find(p => p.id === activePeriodId);

  return (
    <div className="relative">
      <button
        className={`p-2 rounded-xl transition-colors ${visible ? 'bg-cyan-100 text-cyan-700' : 'bg-card/95 text-muted-foreground hover:bg-muted/80'} backdrop-blur-md shadow-sm border border-border/50`}
        onClick={() => setShowPanel(!showPanel)}
        title="Timeline"
      >
        <Calendar className="w-5 h-5" />
      </button>

      {showPanel && (
        <div
          className="absolute top-full mt-2 right-0 bg-card/98 backdrop-blur-lg rounded-xl shadow-xl border border-border/60 p-4 min-w-[300px] z-50"
          onPointerDown={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm text-foreground">Timeline</h3>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={onToggleVisible}
                  className="rounded"
                />
                Show
              </label>
              <button onClick={() => setShowPanel(false)} className="p-1 hover:bg-muted rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[400px] overflow-auto">
            {periods.map(period => (
              <div
                key={period.id}
                className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                  activePeriodId === period.id ? 'border-cyan-400 bg-cyan-50' : 'border-border hover:border-gray-300'
                }`}
                onClick={() => {
                  onSetActivePeriod(period.id);
                  onNavigateToPeriod(period);
                }}
              >
                {editingId === period.id ? (
                  <div className="space-y-2" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      value={period.title}
                      onChange={e => onUpdatePeriod(period.id, { title: e.target.value })}
                      className="w-full text-sm font-medium bg-transparent border-b border-gray-300 outline-none pb-1"
                      placeholder="Dream title..."
                      autoFocus
                    />
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground shrink-0">From:</span>
                      <select
                        value={period.startMonth}
                        onChange={e => onUpdatePeriod(period.id, { startMonth: Number(e.target.value) })}
                        className="bg-muted rounded px-1.5 py-0.5 text-xs"
                      >
                        {MONTH_OPTIONS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                      </select>
                      <select
                        value={period.startYear}
                        onChange={e => onUpdatePeriod(period.id, { startYear: Number(e.target.value) })}
                        className="bg-muted rounded px-1.5 py-0.5 text-xs"
                      >
                        {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground shrink-0">To:</span>
                      <input
                        type="number"
                        min={1}
                        max={new Date(period.endYear, period.endMonth + 1, 0).getDate()}
                        value={period.endDay}
                        onChange={e => {
                          const maxDay = new Date(period.endYear, period.endMonth + 1, 0).getDate();
                          onUpdatePeriod(period.id, { endDay: Math.min(Math.max(1, Number(e.target.value)), maxDay) });
                        }}
                        className="bg-muted rounded px-1.5 py-0.5 text-xs w-12"
                      />
                      <select
                        value={period.endMonth}
                        onChange={e => {
                          const newEndMonth = Number(e.target.value);
                          const maxDay = new Date(period.endYear, newEndMonth + 1, 0).getDate();
                          const updates: any = { endMonth: newEndMonth };
                          if (period.endDay > maxDay) updates.endDay = maxDay;
                          if (period.endYear < period.startYear || (period.endYear === period.startYear && newEndMonth < period.startMonth)) {
                            updates.startMonth = newEndMonth;
                            updates.startYear = period.endYear;
                          }
                          onUpdatePeriod(period.id, updates);
                        }}
                        className="bg-muted rounded px-1.5 py-0.5 text-xs"
                      >
                        {MONTH_OPTIONS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                      </select>
                      <select
                        value={period.endYear}
                        onChange={e => {
                          const newEndYear = Number(e.target.value);
                          const updates: any = { endYear: newEndYear };
                          if (newEndYear < period.startYear || (newEndYear === period.startYear && period.endMonth < period.startMonth)) {
                            updates.startYear = newEndYear;
                            updates.startMonth = period.endMonth;
                          }
                          onUpdatePeriod(period.id, updates);
                        }}
                        className="bg-muted rounded px-1.5 py-0.5 text-xs"
                      >
                        {YEAR_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div className="flex justify-end gap-1">
                      <button
                        className="text-xs text-red-500 hover:text-red-600 px-2 py-1"
                        onClick={() => onDeletePeriod(period.id)}
                      >
                        Delete
                      </button>
                      <button
                        className="text-xs text-cyan-600 hover:text-cyan-700 px-2 py-1 font-medium"
                        onClick={() => setEditingId(null)}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{period.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {MONTH_OPTIONS[period.startMonth]} {period.startYear} — {period.endDay} {MONTH_OPTIONS[period.endMonth]} {period.endYear}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        className="p-1 hover:bg-muted rounded text-muted-foreground"
                        onClick={(e) => { e.stopPropagation(); setEditingId(period.id); }}
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1 hover:bg-red-50 rounded text-muted-foreground hover:text-red-500"
                        onClick={(e) => { e.stopPropagation(); onDeletePeriod(period.id); }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-gray-300 text-sm text-muted-foreground hover:bg-muted/50 transition-colors"
            onClick={handleAddPeriod}
          >
            <Plus className="w-4 h-4" />
            Add Dream Period
          </button>
        </div>
      )}
    </div>
  );
}

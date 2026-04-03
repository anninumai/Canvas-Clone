import { useState, useEffect, useCallback } from 'react';
import { TimelineConfig, DreamPeriod } from '../lib/types';

const TIMELINE_KEY = 'whiteboard-timeline';

const defaultConfig: TimelineConfig = {
  visible: true,
  periods: [],
  activePeriodId: null,
};

export function useTimeline() {
  const [config, setConfigState] = useState<TimelineConfig>(defaultConfig);

  useEffect(() => {
    const saved = localStorage.getItem(TIMELINE_KEY);
    if (saved) {
      try {
        setConfigState(JSON.parse(saved));
      } catch {}
    }
  }, []);

  const saveConfig = useCallback((c: TimelineConfig) => {
    try {
      localStorage.setItem(TIMELINE_KEY, JSON.stringify(c));
    } catch {}
  }, []);

  const setConfig = useCallback((updater: TimelineConfig | ((prev: TimelineConfig) => TimelineConfig)) => {
    setConfigState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveConfig(next);
      return next;
    });
  }, [saveConfig]);

  const toggleVisible = useCallback(() => {
    setConfig(prev => ({ ...prev, visible: !prev.visible }));
  }, [setConfig]);

  const addPeriod = useCallback((period: DreamPeriod) => {
    setConfig(prev => ({
      ...prev,
      periods: [...prev.periods, period],
      activePeriodId: period.id,
    }));
  }, [setConfig]);

  const updatePeriod = useCallback((id: string, updates: Partial<DreamPeriod>) => {
    setConfig(prev => ({
      ...prev,
      periods: prev.periods.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
  }, [setConfig]);

  const deletePeriod = useCallback((id: string) => {
    setConfig(prev => ({
      ...prev,
      periods: prev.periods.filter(p => p.id !== id),
      activePeriodId: prev.activePeriodId === id ? null : prev.activePeriodId,
    }));
  }, [setConfig]);

  const setActivePeriod = useCallback((id: string | null) => {
    setConfig(prev => ({ ...prev, activePeriodId: id }));
  }, [setConfig]);

  const activePeriod = config.periods.find(p => p.id === config.activePeriodId) ?? null;

  return {
    config,
    activePeriod,
    toggleVisible,
    addPeriod,
    updatePeriod,
    deletePeriod,
    setActivePeriod,
  };
}

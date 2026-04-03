import { useState, useEffect, useCallback, useMemo } from 'react';
import { TimelineTag, GoalPageData, ImageGroup } from '../lib/types';

const TIMELINE_TAGS_KEY = 'whiteboard-timeline-tags';
const GOAL_PAGES_KEY = 'whiteboard-goal-pages';
const GROUPS_STORAGE_KEY = 'whiteboard-groups';

export interface GoalTagInfo {
  tag: string;
  groupId: string;
  groupTitle: string;
}

export function useTimelineTags() {
  const [tags, setTagsState] = useState<TimelineTag[]>([]);
  const [goalPages, setGoalPages] = useState<GoalPageData[]>([]);
  const [groups, setGroups] = useState<ImageGroup[]>([]);

  const loadExternalData = useCallback(() => {
    const savedPages = localStorage.getItem(GOAL_PAGES_KEY);
    if (savedPages) { try { setGoalPages(JSON.parse(savedPages)); } catch {} }
    const savedGroups = localStorage.getItem(GROUPS_STORAGE_KEY);
    if (savedGroups) { try { setGroups(JSON.parse(savedGroups)); } catch {} }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(TIMELINE_TAGS_KEY);
    if (saved) { try { setTagsState(JSON.parse(saved)); } catch {} }
    loadExternalData();
  }, [loadExternalData]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === GOAL_PAGES_KEY || e.key === GROUPS_STORAGE_KEY) {
        loadExternalData();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [loadExternalData]);

  const saveTags = useCallback((t: TimelineTag[]) => {
    try { localStorage.setItem(TIMELINE_TAGS_KEY, JSON.stringify(t)); } catch {}
  }, []);

  const goalTags = useMemo<GoalTagInfo[]>(() => {
    const result: GoalTagInfo[] = [];
    const seen = new Set<string>();
    goalPages.forEach(page => {
      const group = groups.find(g => g.id === page.groupId);
      if (!group) return;
      const regex = /#([^\s#]+)/g;
      let match;
      while ((match = regex.exec(page.memo)) !== null) {
        const key = `${match[1]}::${page.groupId}`;
        if (!seen.has(key)) {
          seen.add(key);
          result.push({ tag: match[1], groupId: page.groupId, groupTitle: group.titleBoxText });
        }
      }
    });
    return result;
  }, [goalPages, groups]);

  const addTag = useCallback((tag: TimelineTag) => {
    setTagsState(prev => {
      const next = [...prev, tag];
      saveTags(next);
      return next;
    });
  }, [saveTags]);

  const updateTag = useCallback((id: string, updates: Partial<TimelineTag>) => {
    setTagsState(prev => {
      const next = prev.map(t => t.id === id ? { ...t, ...updates } : t);
      saveTags(next);
      return next;
    });
  }, [saveTags]);

  const deleteTag = useCallback((id: string) => {
    setTagsState(prev => {
      const next = prev.filter(t => t.id !== id);
      saveTags(next);
      return next;
    });
  }, [saveTags]);

  return {
    timelineTags: tags,
    goalTags,
    groups,
    addTag,
    updateTag,
    deleteTag,
    refreshGoalData: loadExternalData,
  };
}

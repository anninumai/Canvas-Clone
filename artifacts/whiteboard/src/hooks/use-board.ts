import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BoardElement, Camera, ActionState, Point, Size, Bounds, ElementType, ShapeType, ImageGroup } from '../lib/types';

const STORAGE_KEY = 'whiteboard-state';
const GROUPS_STORAGE_KEY = 'whiteboard-groups';

interface UseBoardProps {
  initialCamera?: Camera;
}

export function useBoard({ initialCamera = { x: 0, y: 0, zoom: 1 } }: UseBoardProps = {}) {
  const [elements, setElementsState] = useState<BoardElement[]>([]);
  const [imageGroups, setImageGroupsState] = useState<ImageGroup[]>([]);
  const [history, setHistory] = useState<BoardElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [camera, setCamera] = useState<Camera>(initialCamera);
  const [actionState, setActionState] = useState<ActionState>({ type: 'idle' });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setElementsState(parsed);
          setHistory([parsed]);
          setHistoryIndex(0);
        } catch (e) {
          console.error('Failed to parse saved board state', e);
        }
      }
      const savedGroups = localStorage.getItem(GROUPS_STORAGE_KEY);
      if (savedGroups) {
        try {
          setImageGroupsState(JSON.parse(savedGroups));
        } catch (e) {
          console.error('Failed to parse saved groups', e);
        }
      }
    }
  }, []);

  const saveHistory = useCallback((newElements: BoardElement[]) => {
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newElements);
      if (newHistory.length > 20) newHistory.shift();
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 19));
  }, [historyIndex]);

  const safeSave = useCallback((key: string, data: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        console.warn('localStorage quota exceeded, clearing old data...');
        try {
          localStorage.removeItem(key);
          localStorage.setItem(key, JSON.stringify(data));
        } catch {
          console.error('localStorage save failed even after cleanup');
        }
      }
    }
  }, []);

  const setElements = useCallback((updater: BoardElement[] | ((prev: BoardElement[]) => BoardElement[])) => {
    setElementsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveHistory(next);
      safeSave(STORAGE_KEY, next);
      return next;
    });
  }, [saveHistory, safeSave]);

  const setImageGroups = useCallback((updater: ImageGroup[] | ((prev: ImageGroup[]) => ImageGroup[])) => {
    setImageGroupsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      safeSave(GROUPS_STORAGE_KEY, next);
      return next;
    });
  }, [safeSave]);

  const addElement = useCallback((element: BoardElement) => {
    setElements((prev) => [...prev, element]);
    setSelectedIds([element.id]);
    setActionState({ type: 'idle' });
  }, [setElements]);

  const updateElement = useCallback((id: string, updates: Partial<BoardElement>) => {
    setElements((prev) => 
      prev.map((el) => el.id === id ? { ...el, ...updates } as BoardElement : el)
    );
  }, [setElements]);

  const updateElements = useCallback((ids: string[], updates: Partial<BoardElement>) => {
    setElements((prev) => 
      prev.map((el) => ids.includes(el.id) ? { ...el, ...updates } as BoardElement : el)
    );
  }, [setElements]);

  const deleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const deletedSet = new Set(selectedIds);

    const remainingElements = elements.filter(el => !deletedSet.has(el.id));
    const cleanedElements = remainingElements.map(el =>
      el.parentId && deletedSet.has(el.parentId)
        ? { ...el, parentId: undefined } as BoardElement
        : el
    );

    setElements(cleanedElements);

    const remainingGroupIds = new Set(
      cleanedElements.filter(el => el.groupId).map(el => el.groupId!)
    );
    setImageGroups(prev => prev.filter(g => remainingGroupIds.has(g.id)));

    setSelectedIds([]);
  }, [selectedIds, elements, setElements, setImageGroups]);

  const groupSelectedImages = useCallback(() => {
    const selectedElements = elements.filter(el => selectedIds.includes(el.id));
    if (selectedElements.length < 1) return;

    const groupId = Math.random().toString(36).substring(7);
    const newGroup: ImageGroup = {
      id: groupId,
      titleBoxText: '',
      titleBoxColor: '#Fef08a',
    };

    setImageGroups(prev => [...prev, newGroup]);
    setElements(prev => prev.map(el =>
      selectedIds.includes(el.id) ? { ...el, groupId } as BoardElement : el
    ));
  }, [elements, selectedIds, setElements, setImageGroups]);

  const ungroupElements = useCallback((groupId: string) => {
    setElements(prev => prev.map(el =>
      el.groupId === groupId ? { ...el, groupId: undefined } as BoardElement : el
    ));
    setImageGroups(prev => prev.filter(g => g.id !== groupId));
  }, [setElements, setImageGroups]);

  const updateImageGroup = useCallback((groupId: string, updates: Partial<ImageGroup>) => {
    setImageGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, ...updates } : g
    ));
  }, [setImageGroups]);

  const bringToFront = useCallback((id: string) => {
    setElements((prev) => {
      const el = prev.find(e => e.id === id);
      if (!el) return prev;
      return [...prev.filter(e => e.id !== id), el];
    });
  }, [setElements]);

  const sendToBack = useCallback((id: string) => {
    setElements((prev) => {
      const el = prev.find(e => e.id === id);
      if (!el) return prev;
      return [el, ...prev.filter(e => e.id !== id)];
    });
  }, [setElements]);

  const bringForward = useCallback((id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex(e => e.id === id);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const next = [...prev];
      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      return next;
    });
  }, [setElements]);

  const sendBackward = useCallback((id: string) => {
    setElements((prev) => {
      const idx = prev.findIndex(e => e.id === id);
      if (idx <= 0) return prev;
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  }, [setElements]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setElementsState(history[prevIndex]);
      safeSave(STORAGE_KEY, history[prevIndex]);
    }
  }, [history, historyIndex, safeSave]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setElementsState(history[nextIndex]);
      safeSave(STORAGE_KEY, history[nextIndex]);
    }
  }, [history, historyIndex, safeSave]);

  return {
    elements,
    imageGroups,
    selectedIds,
    camera,
    actionState,
    setElements,
    setSelectedIds,
    setCamera,
    setActionState,
    addElement,
    updateElement,
    updateElements,
    deleteSelected,
    undo,
    redo,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    groupSelectedImages,
    ungroupElements,
    updateImageGroup,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
  };
}

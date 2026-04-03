import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BoardElement, Camera, ActionState, Point, Size, Bounds, ElementType, ShapeType } from '../lib/types';

const STORAGE_KEY = 'whiteboard-state';

interface UseBoardProps {
  initialCamera?: Camera;
}

export function useBoard({ initialCamera = { x: 0, y: 0, zoom: 1 } }: UseBoardProps = {}) {
  const [elements, setElementsState] = useState<BoardElement[]>([]);
  const [history, setHistory] = useState<BoardElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [camera, setCamera] = useState<Camera>(initialCamera);
  const [actionState, setActionState] = useState<ActionState>({ type: 'idle' });

  // Load initial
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
    }
  }, []);

  const saveHistory = useCallback((newElements: BoardElement[]) => {
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newElements);
      // keep last 50
      if (newHistory.length > 50) newHistory.shift();
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const setElements = useCallback((updater: BoardElement[] | ((prev: BoardElement[]) => BoardElement[])) => {
    setElementsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveHistory(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, [saveHistory]);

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
    setElements((prev) => {
      const filtered = prev.filter((el) => !deletedSet.has(el.id));
      return filtered.map(el => 
        el.parentId && deletedSet.has(el.parentId) 
          ? { ...el, parentId: undefined } as BoardElement 
          : el
      );
    });
    setSelectedIds([]);
  }, [selectedIds, setElements]);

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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history[prevIndex]));
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setElementsState(history[nextIndex]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history[nextIndex]));
    }
  }, [history, historyIndex]);

  return {
    elements,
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
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
  };
}

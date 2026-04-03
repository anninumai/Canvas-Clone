import { useState, useCallback } from 'react';

export function useHistory<T>(initialState: T) {
  const [past, setPast] = useState<T[]>([]);
  const [present, setPresent] = useState<T>(initialState);
  const [future, setFuture] = useState<T[]>([]);

  const set = useCallback((newState: T | ((curr: T) => T)) => {
    setPresent((current) => {
      const resolvedNewState = typeof newState === 'function' ? (newState as Function)(current) : newState;
      if (current === resolvedNewState) return current;
      
      setPast((prev) => [...prev, current]);
      setFuture([]);
      return resolvedNewState;
    });
  }, []);

  const undo = useCallback(() => {
    if (past.length === 0) return;
    
    setPast((prev) => {
      const newPast = [...prev];
      const previous = newPast.pop();
      
      if (previous !== undefined) {
        setPresent((current) => {
          setFuture((f) => [current, ...f]);
          return previous;
        });
      }
      return newPast;
    });
  }, [past]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    
    setFuture((prev) => {
      const newFuture = [...prev];
      const next = newFuture.shift();
      
      if (next !== undefined) {
        setPresent((current) => {
          setPast((p) => [...p, current]);
          return next;
        });
      }
      return newFuture;
    });
  }, [future]);

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  return { state: present, set, undo, redo, canUndo, canRedo };
}

import React, { useRef, useState } from 'react';
import { BoardElement, Camera, ActionState, Point, Bounds } from '@/lib/types';
import { CanvasElement } from './canvas-element';

interface CanvasProps {
  elements: BoardElement[];
  selectedIds: string[];
  camera: Camera;
  actionState: ActionState;
  setCamera: React.Dispatch<React.SetStateAction<Camera>>;
  setActionState: React.Dispatch<React.SetStateAction<ActionState>>;
  addElement: (el: BoardElement) => void;
  updateElement: (id: string, updates: Partial<BoardElement>) => void;
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export function Canvas({
  elements, selectedIds, camera, actionState, 
  setCamera, setActionState, addElement, updateElement, setSelectedIds
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Track ongoing changes for smooth dragging without constant history updates
  const [draftElements, setDraftElements] = useState<Record<string, Partial<BoardElement>>>({});

  const screenToCanvas = (x: number, y: number) => {
    return {
      x: (x - camera.x) / camera.zoom,
      y: (y - camera.y) / camera.zoom,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const zoomSensitivity = 0.001;
      const delta = -e.deltaY * zoomSensitivity;
      const newZoom = Math.min(Math.max(camera.zoom * (1 + delta), 0.1), 5);
      
      const pointer = screenToCanvas(e.clientX, e.clientY);
      const newX = e.clientX - pointer.x * newZoom;
      const newY = e.clientY - pointer.y * newZoom;
      
      setCamera({ x: newX, y: newY, zoom: newZoom });
    } else {
      setCamera(prev => ({
        ...prev,
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY
      }));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1 || e.button === 2 || e.altKey || (e.target as HTMLElement).closest('.toolbar')) {
      setActionState({ type: 'panning' });
      return;
    }

    const pos = screenToCanvas(e.clientX, e.clientY);

    if (actionState.type === 'creating') {
      const newId = Math.random().toString(36).substring(7);
      const baseEl = {
        id: newId,
        x: pos.x,
        y: pos.y,
        width: actionState.elementType === 'sticky' ? 200 : actionState.elementType === 'text' ? 200 : 150,
        height: actionState.elementType === 'sticky' ? 200 : actionState.elementType === 'text' ? 50 : 150,
        color: actionState.color || '#Fef08a'
      };

      if (actionState.elementType === 'sticky') {
        addElement({ ...baseEl, type: 'sticky', text: '' });
      } else if (actionState.elementType === 'text') {
        addElement({ ...baseEl, type: 'text', text: 'Double click to edit', color: '#000000' });
      } else if (actionState.elementType === 'shape') {
        addElement({ ...baseEl, type: 'shape', shapeType: actionState.shapeType || 'rectangle' });
      }
      return;
    }

    if ((e.target as HTMLElement).id === 'canvas-bg') {
      setSelectedIds([]);
      setActionState({ type: 'selecting', startPos: pos, currentPos: pos });
    }
  };

  const handleElementPointerDown = (e: React.PointerEvent, id: string) => {
    if (actionState.type !== 'idle') return;
    e.stopPropagation();

    const target = e.target as HTMLElement;
    const isHandle = target.dataset.handle;
    const pos = screenToCanvas(e.clientX, e.clientY);

    if (!selectedIds.includes(id)) {
      setSelectedIds(e.shiftKey ? [...selectedIds, id] : [id]);
    }

    if (isHandle) {
      const el = elements.find(e => e.id === id);
      if (el) {
        setActionState({
          type: 'resizing',
          elementId: id,
          handle: isHandle,
          startPos: pos,
          initialBounds: { x: el.x, y: el.y, width: el.width, height: el.height }
        });
      }
    } else {
      const initialElements = elements.filter(el => selectedIds.includes(el.id) || el.id === id);
      setActionState({
        type: 'moving',
        startPos: pos,
        initialElements
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (actionState.type === 'panning') {
      setCamera(prev => ({
        ...prev,
        x: prev.x + e.movementX,
        y: prev.y + e.movementY
      }));
      return;
    }

    const pos = screenToCanvas(e.clientX, e.clientY);

    if (actionState.type === 'selecting') {
      setActionState({ ...actionState, currentPos: pos });
      
      const selectRect = {
        x: Math.min(actionState.startPos.x, pos.x),
        y: Math.min(actionState.startPos.y, pos.y),
        width: Math.abs(pos.x - actionState.startPos.x),
        height: Math.abs(pos.y - actionState.startPos.y),
      };

      const selected = elements.filter(el => {
        return (
          el.x < selectRect.x + selectRect.width &&
          el.x + el.width > selectRect.x &&
          el.y < selectRect.y + selectRect.height &&
          el.y + el.height > selectRect.y
        );
      });

      setSelectedIds(selected.map(el => el.id));
      return;
    }

    if (actionState.type === 'moving') {
      const dx = pos.x - actionState.startPos.x;
      const dy = pos.y - actionState.startPos.y;
      
      const newDrafts: Record<string, Partial<BoardElement>> = {};
      actionState.initialElements.forEach(el => {
        newDrafts[el.id] = {
          x: el.x + dx,
          y: el.y + dy,
        };
      });
      setDraftElements(newDrafts);
    }

    if (actionState.type === 'resizing') {
      const { handle, initialBounds, startPos } = actionState;
      const dx = pos.x - startPos.x;
      const dy = pos.y - startPos.y;
      
      let newBounds = { ...initialBounds };

      if (handle.includes('e')) newBounds.width = Math.max(50, initialBounds.width + dx);
      if (handle.includes('s')) newBounds.height = Math.max(50, initialBounds.height + dy);
      if (handle.includes('w')) {
        const d = Math.min(dx, initialBounds.width - 50);
        newBounds.x = initialBounds.x + d;
        newBounds.width = initialBounds.width - d;
      }
      if (handle.includes('n')) {
        const d = Math.min(dy, initialBounds.height - 50);
        newBounds.y = initialBounds.y + d;
        newBounds.height = initialBounds.height - d;
      }

      setDraftElements({
        [actionState.elementId]: newBounds
      });
    }
  };

  const handlePointerUp = () => {
    if (actionState.type === 'moving' || actionState.type === 'resizing') {
      // Commit drafts to actual state
      Object.entries(draftElements).forEach(([id, updates]) => {
        updateElement(id, updates);
      });
      setDraftElements({});
    }

    setActionState({ type: 'idle' });
  };

  const handleDoubleClick = (id: string) => {
    // Add double click logic if needed
  };

  const handleTextChange = (id: string, text: string) => {
    updateElement(id, { text } as any); // Type cast since not all elements have text
  };

  // Merge actual elements with drafts for rendering
  const renderElements = elements.map(el => {
    if (draftElements[el.id]) {
      return { ...el, ...draftElements[el.id] };
    }
    return el;
  });

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ cursor: actionState.type === 'panning' ? 'grab' : actionState.type === 'creating' ? 'crosshair' : 'default' }}
    >
      <div 
        id="canvas-bg"
        className="absolute inset-0 canvas-bg pointer-events-auto"
        style={{
          backgroundPosition: `${camera.x}px ${camera.y}px`,
          backgroundSize: `${24 * camera.zoom}px ${24 * camera.zoom}px`
        }}
      />

      <div 
        className="absolute origin-top-left will-change-transform"
        style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})` }}
      >
        {renderElements.map(el => (
          <CanvasElement
            key={el.id}
            element={el as BoardElement}
            isSelected={selectedIds.includes(el.id)}
            camera={camera}
            onPointerDown={handleElementPointerDown}
            onDoubleClick={handleDoubleClick}
            onTextChange={handleTextChange}
          />
        ))}

        {actionState.type === 'selecting' && (
          <div 
            className="absolute border border-primary bg-primary/10 pointer-events-none z-50"
            style={{
              left: Math.min(actionState.startPos.x, actionState.currentPos.x),
              top: Math.min(actionState.startPos.y, actionState.currentPos.y),
              width: Math.abs(actionState.currentPos.x - actionState.startPos.x),
              height: Math.abs(actionState.currentPos.y - actionState.startPos.y)
            }}
          />
        )}
      </div>
    </div>
  );
}

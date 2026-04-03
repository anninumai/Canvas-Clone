import { useRef, useState, useMemo, useEffect } from 'react';
import { BoardElement, Camera, ActionState, Point, ImageGroup, DreamPeriod, TimelineTag } from '@/lib/types';
import { CanvasElement } from './canvas-element';
import { GroupTitleBox } from './group-title-box';
import { TimelineOverlay } from './timeline-overlay';
import { TimelineTagNode } from './timeline-tag-node';

interface CanvasProps {
  elements: BoardElement[];
  imageGroups: ImageGroup[];
  selectedIds: string[];
  camera: Camera;
  actionState: ActionState;
  setCamera: React.Dispatch<React.SetStateAction<Camera>>;
  setActionState: React.Dispatch<React.SetStateAction<ActionState>>;
  addElement: (el: BoardElement) => void;
  updateElement: (id: string, updates: Partial<BoardElement>) => void;
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onGroup: () => void;
  onUngroup: (groupId: string) => void;
  onUpdateGroup: (groupId: string, updates: Partial<ImageGroup>) => void;
  timelineVisible?: boolean;
  activePeriod?: DreamPeriod | null;
  periods?: DreamPeriod[];
  timelineTags?: TimelineTag[];
  onUpdateTimelineTag?: (id: string, updates: Partial<TimelineTag>) => void;
  onDeleteTimelineTag?: (id: string) => void;
  onDropTag?: (tagName: string, groupId: string | null, canvasX: number, canvasY: number) => void;
}

export function Canvas({
  elements, imageGroups, selectedIds, camera, actionState, 
  setCamera, setActionState, addElement, updateElement, setSelectedIds,
  onBringToFront, onSendToBack, onBringForward, onSendBackward, onDelete, onDuplicate,
  onGroup, onUngroup, onUpdateGroup,
  timelineVisible = false, activePeriod = null, periods = [],
  timelineTags = [], onUpdateTimelineTag, onDeleteTimelineTag, onDropTag
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftElements, setDraftElements] = useState<Record<string, Partial<BoardElement>>>({});
  const [viewportSize, setViewportSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const onResize = () => setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const adoptElementsIntoFrame = (frameId: string, frameX: number, frameY: number, frameW: number, frameH: number) => {
    const titleBarHeight = 32;
    elements.forEach(el => {
      if (el.type === 'frame' || el.id === frameId) return;
      if (el.parentId) return;
      const elCenterX = el.x + el.width / 2;
      const elCenterY = el.y + el.height / 2;
      if (
        elCenterX >= frameX &&
        elCenterX <= frameX + frameW &&
        elCenterY >= frameY + titleBarHeight &&
        elCenterY <= frameY + frameH
      ) {
        updateElement(el.id, { parentId: frameId });
      }
    });
  };

  const screenToCanvas = (x: number, y: number) => {
    return {
      x: (x - camera.x) / camera.zoom,
      y: (y - camera.y) / camera.zoom,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const zoomSensitivity = 0.005;
      const delta = -e.deltaY * zoomSensitivity;
      const newZoom = Math.min(Math.max(camera.zoom * (1 + delta), 0.02), 5);
      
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
        width: actionState.elementType === 'sticky' ? 200 : actionState.elementType === 'text' ? 200 : actionState.elementType === 'frame' ? 500 : 150,
        height: actionState.elementType === 'sticky' ? 200 : actionState.elementType === 'text' ? 50 : actionState.elementType === 'frame' ? 400 : 150,
        color: actionState.color || '#Fef08a'
      };

      if (actionState.elementType === 'sticky') {
        addElement({ ...baseEl, type: 'sticky', text: '' });
      } else if (actionState.elementType === 'text') {
        addElement({ ...baseEl, type: 'text', text: 'Double click to edit', color: '#000000' });
      } else if (actionState.elementType === 'shape') {
        addElement({ ...baseEl, type: 'shape', shapeType: actionState.shapeType || 'rectangle' });
      } else if (actionState.elementType === 'frame') {
        addElement({ ...baseEl, type: 'frame', title: 'Frame', color: '#f3f4f6' });
        adoptElementsIntoFrame(newId, baseEl.x, baseEl.y, baseEl.width, baseEl.height);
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
      const movingIds = new Set(selectedIds.includes(id) ? selectedIds : [id]);
      const movingElements = elements.filter(el => movingIds.has(el.id));

      const childElements = movingElements.some(el => el.type === 'frame')
        ? elements.filter(el => el.parentId && movingIds.has(el.parentId))
        : [];

      const groupedElements: BoardElement[] = [];
      movingElements.forEach(el => {
        if (el.groupId) {
          elements.forEach(other => {
            if (other.groupId === el.groupId && !movingIds.has(other.id)) {
              groupedElements.push(other);
            }
          });
        }
      });

      const allMoving = [
        ...movingElements,
        ...childElements.filter(c => !movingIds.has(c.id)),
        ...groupedElements.filter(g => !movingIds.has(g.id) && !childElements.find(c => c.id === g.id)),
      ];
      setActionState({
        type: 'moving',
        startPos: pos,
        initialElements: allMoving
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
      
      const newBounds = { ...initialBounds };
      const minSize = 30;

      if (handle === 'tl') {
        const dxClamped = Math.min(dx, initialBounds.width - minSize);
        const dyClamped = Math.min(dy, initialBounds.height - minSize);
        newBounds.x = initialBounds.x + dxClamped;
        newBounds.y = initialBounds.y + dyClamped;
        newBounds.width = initialBounds.width - dxClamped;
        newBounds.height = initialBounds.height - dyClamped;
      } else if (handle === 'tr') {
        const dyClamped = Math.min(dy, initialBounds.height - minSize);
        newBounds.y = initialBounds.y + dyClamped;
        newBounds.width = Math.max(minSize, initialBounds.width + dx);
        newBounds.height = initialBounds.height - dyClamped;
      } else if (handle === 'bl') {
        const dxClamped = Math.min(dx, initialBounds.width - minSize);
        newBounds.x = initialBounds.x + dxClamped;
        newBounds.width = initialBounds.width - dxClamped;
        newBounds.height = Math.max(minSize, initialBounds.height + dy);
      } else if (handle === 'br') {
        newBounds.width = Math.max(minSize, initialBounds.width + dx);
        newBounds.height = Math.max(minSize, initialBounds.height + dy);
      } else if (handle === 'tm') {
        const dyClamped = Math.min(dy, initialBounds.height - minSize);
        newBounds.y = initialBounds.y + dyClamped;
        newBounds.height = initialBounds.height - dyClamped;
      } else if (handle === 'bm') {
        newBounds.height = Math.max(minSize, initialBounds.height + dy);
      } else if (handle === 'ml') {
        const dxClamped = Math.min(dx, initialBounds.width - minSize);
        newBounds.x = initialBounds.x + dxClamped;
        newBounds.width = initialBounds.width - dxClamped;
      } else if (handle === 'mr') {
        newBounds.width = Math.max(minSize, initialBounds.width + dx);
      }

      setDraftElements({
        [actionState.elementId]: newBounds
      });
    }
  };

  const handlePointerUp = () => {
    if (actionState.type === 'moving' || actionState.type === 'resizing') {
      const updatedPositions: Record<string, Partial<BoardElement>> = { ...draftElements };

      if (actionState.type === 'moving') {
        const movedIds = new Set(Object.keys(updatedPositions));
        const userDraggedIds = new Set(
          actionState.initialElements
            .filter(el => el.type !== 'frame' || movedIds.has(el.id))
            .filter(el => {
              const isChildOfMovedFrame = el.parentId && movedIds.has(el.parentId);
              return !isChildOfMovedFrame;
            })
            .map(el => el.id)
        );

        const allFrames = elements.filter(el => el.type === 'frame');

        movedIds.forEach(id => {
          const el = elements.find(e => e.id === id);
          if (!el || el.type === 'frame') return;
          if (!userDraggedIds.has(id)) return;

          const finalX = (updatedPositions[id]?.x ?? el.x);
          const finalY = (updatedPositions[id]?.y ?? el.y);
          const finalW = el.width;
          const finalH = el.height;

          const elCenterX = finalX + finalW / 2;
          const elCenterY = finalY + finalH / 2;

          let foundFrame: string | undefined;
          for (const frame of allFrames) {
            const frameX = updatedPositions[frame.id]?.x ?? frame.x;
            const frameY = updatedPositions[frame.id]?.y ?? frame.y;
            const titleBarHeight = 32;

            if (
              elCenterX >= frameX &&
              elCenterX <= frameX + frame.width &&
              elCenterY >= frameY + titleBarHeight &&
              elCenterY <= frameY + frame.height
            ) {
              foundFrame = frame.id;
              break;
            }
          }

          if (foundFrame) {
            updatedPositions[id] = { ...updatedPositions[id], parentId: foundFrame };
          } else if (el.parentId) {
            updatedPositions[id] = { ...updatedPositions[id], parentId: undefined };
          }
        });
      }

      Object.entries(updatedPositions).forEach(([id, updates]) => {
        updateElement(id, updates);
      });

      if (actionState.type === 'resizing') {
        const resizedEl = elements.find(e => e.id === actionState.elementId);
        if (resizedEl && resizedEl.type === 'frame') {
          const draft = draftElements[resizedEl.id];
          const frameX = draft?.x ?? resizedEl.x;
          const frameY = draft?.y ?? resizedEl.y;
          const frameW = draft?.width ?? resizedEl.width;
          const frameH = draft?.height ?? resizedEl.height;
          const titleBarHeight = 32;
          elements.forEach(el => {
            if (el.type === 'frame' || el.id === resizedEl.id) return;
            const elCenterX = el.x + el.width / 2;
            const elCenterY = el.y + el.height / 2;
            const isInside =
              elCenterX >= frameX &&
              elCenterX <= frameX + frameW &&
              elCenterY >= frameY + titleBarHeight &&
              elCenterY <= frameY + frameH;
            if (isInside && !el.parentId) {
              updateElement(el.id, { parentId: resizedEl.id });
            } else if (!isInside && el.parentId === resizedEl.id) {
              updateElement(el.id, { parentId: undefined });
            }
          });
        }
      }

      setDraftElements({});
    }

    setActionState({ type: 'idle' });
  };

  const handleDoubleClick = (_id: string) => {
  };

  const handleTextChange = (id: string, text: string) => {
    const el = elements.find(e => e.id === id);
    if (el && el.type === 'image') {
      updateElement(id, { caption: text } as any);
    } else if (el && el.type === 'frame') {
      updateElement(id, { title: text } as any);
    } else {
      updateElement(id, { text } as any);
    }
  };

  const handleCaptionColorChange = (id: string, color: string) => {
    updateElement(id, { captionColor: color } as any);
  };

  const handleLinkPeriod = (id: string, periodId: string | null) => {
    const el = elements.find(e => e.id === id);
    if (!el || el.type !== 'frame') return;
    if (periodId) {
      const period = periods.find(p => p.id === periodId);
      if (period) {
        updateElement(id, { periodId, title: period.title } as any);
      }
    } else {
      updateElement(id, { periodId: undefined } as any);
    }
  };

  const renderElements = useMemo(() => {
    const resolved = elements.map(el => {
      if (draftElements[el.id]) {
        return { ...el, ...draftElements[el.id] };
      }
      return el;
    });
    const frames = resolved.filter(el => el.type === 'frame');
    const nonFrames = resolved.filter(el => el.type !== 'frame');
    return [...frames, ...nonFrames];
  }, [elements, draftElements]);

  const multipleSelected = selectedIds.length > 1;

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault();
        const data = e.dataTransfer.getData('application/timeline-tag');
        if (data && onDropTag) {
          try {
            const { tagName, groupId } = JSON.parse(data);
            const pos = screenToCanvas(e.clientX, e.clientY);
            onDropTag(tagName, groupId, pos.x, pos.y);
          } catch {}
        }
      }}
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
        <TimelineOverlay
          camera={camera}
          viewportWidth={viewportSize.w}
          viewportHeight={viewportSize.h}
          activePeriod={activePeriod}
          visible={timelineVisible}
        />

        {renderElements.map(el => (
          <CanvasElement
            key={el.id}
            element={el as BoardElement}
            isSelected={selectedIds.includes(el.id)}
            camera={camera}
            onPointerDown={handleElementPointerDown}
            onDoubleClick={handleDoubleClick}
            onTextChange={handleTextChange}
            onCaptionColorChange={handleCaptionColorChange}
            onBringToFront={onBringToFront}
            onSendToBack={onSendToBack}
            onBringForward={onBringForward}
            onSendBackward={onSendBackward}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            onGroup={onGroup}
            onUngroup={onUngroup}
            multipleSelected={multipleSelected}
            periods={periods}
            onLinkPeriod={handleLinkPeriod}
          />
        ))}

        {imageGroups.map(group => {
          const groupEls = renderElements.filter(el => el.groupId === group.id);
          const isAnySelected = groupEls.some(el => selectedIds.includes(el.id));
          return (
            <GroupTitleBox
              key={group.id}
              group={group}
              groupElements={groupEls}
              isAnySelected={isAnySelected}
              onUpdateGroup={onUpdateGroup}
            />
          );
        })}

        {timelineTags.map(tag => (
          <TimelineTagNode
            key={tag.id}
            tag={tag}
            groups={imageGroups}
            camera={camera}
            onUpdateTag={onUpdateTimelineTag || (() => {})}
            onDeleteTag={onDeleteTimelineTag || (() => {})}
            screenToCanvas={screenToCanvas}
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

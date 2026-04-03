import { useState, useRef, useEffect } from 'react';
import { TimelineTag, ImageGroup, Camera } from '@/lib/types';

interface TimelineTagNodeProps {
  tag: TimelineTag;
  groups: ImageGroup[];
  camera: Camera;
  onUpdateTag: (id: string, updates: Partial<TimelineTag>) => void;
  onDeleteTag: (id: string) => void;
  screenToCanvas: (x: number, y: number) => { x: number; y: number };
}

export function TimelineTagNode({ tag, groups, camera, onUpdateTag, onDeleteTag, screenToCanvas }: TimelineTagNodeProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const nodeRef = useRef<HTMLDivElement>(null);

  const associatedGroup = groups.find(g => g.id === tag.groupId);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setIsDragging(true);
    setDragStart(screenToCanvas(e.clientX, e.clientY));
    setDragOffset({ x: 0, y: 0 });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const pos = screenToCanvas(e.clientX, e.clientY);
    setDragOffset({ x: pos.x - dragStart.x, y: pos.y - dragStart.y });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    const moved = Math.abs(dragOffset.x) + Math.abs(dragOffset.y);
    if (moved > 5) {
      onUpdateTag(tag.id, { x: tag.x + dragOffset.x, y: tag.y + dragOffset.y });
    } else {
      setShowPicker(prev => !prev);
    }
    setDragOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!showPicker) return;
    const close = (e: MouseEvent) => {
      if (nodeRef.current && !nodeRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showPicker]);

  const displayX = tag.x + dragOffset.x;
  const displayY = tag.y + dragOffset.y;

  return (
    <div
      ref={nodeRef}
      className="absolute"
      style={{
        left: displayX,
        top: displayY,
        transform: 'translate(-50%, -50%)',
        zIndex: 10,
      }}
    >
      <div
        className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer select-none whitespace-nowrap transition-shadow ${
          isDragging ? 'shadow-lg' : 'shadow-sm hover:shadow-md'
        } ${
          associatedGroup
            ? 'text-white'
            : 'bg-white text-gray-700 border border-gray-300'
        }`}
        style={associatedGroup ? { backgroundColor: associatedGroup.titleBoxColor || '#6b7280' } : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <span className="opacity-70">#</span>
        <span>{tag.tag}</span>
      </div>

      {associatedGroup && (
        <div className="text-[9px] text-gray-400 text-center mt-0.5 pointer-events-none">
          {associatedGroup.titleBoxText}
        </div>
      )}

      {showPicker && (
        <div
          className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-xl border border-gray-200 p-2 min-w-[160px] z-50"
          style={{ transform: `translate(-50%, 0) scale(${1 / camera.zoom})`, transformOrigin: 'top center' }}
          onPointerDown={e => e.stopPropagation()}
        >
          <div className="text-[10px] text-gray-400 px-2 pb-1 mb-1 border-b border-gray-100">
            Associate with goal:
          </div>
          {groups.length === 0 && (
            <div className="text-xs text-gray-400 px-2 py-1">No goals yet</div>
          )}
          {groups.map(g => (
            <button
              key={g.id}
              className={`w-full text-left text-xs px-2 py-1.5 rounded-lg hover:bg-gray-50 flex items-center gap-2 transition-colors ${
                tag.groupId === g.id ? 'bg-gray-100 font-medium' : ''
              }`}
              onClick={() => {
                onUpdateTag(tag.id, { groupId: tag.groupId === g.id ? null : g.id });
                setShowPicker(false);
              }}
            >
              <div
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: g.titleBoxColor }}
              />
              <span className="truncate">{g.titleBoxText || 'Untitled'}</span>
            </button>
          ))}
          <div className="border-t border-gray-100 mt-1 pt-1">
            <button
              className="w-full text-left text-xs px-2 py-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
              onClick={() => { onDeleteTag(tag.id); setShowPicker(false); }}
            >
              Delete tag
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

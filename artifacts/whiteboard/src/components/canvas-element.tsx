import { useState, useRef, useEffect } from 'react';
import { BoardElement, Camera } from '@/lib/types';

interface CanvasElementProps {
  element: BoardElement;
  isSelected: boolean;
  camera: Camera;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onDoubleClick: (id: string) => void;
  onTextChange: (id: string, newText: string) => void;
}

export function CanvasElement({ 
  element, isSelected, camera, onPointerDown, onDoubleClick, onTextChange 
}: CanvasElementProps) {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.setSelectionRange(inputRef.current.value.length, inputRef.current.value.length);
    }
  }, [isEditing]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (element.type !== 'image') {
      setIsEditing(true);
    }
    onDoubleClick(element.id);
  };

  const handleBlur = () => {
    setIsEditing(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onTextChange(element.id, e.target.value);
  };

  const renderContent = () => {
    if (element.type === 'sticky') {
      return (
        <div 
          className="w-full h-full shadow-md rounded-sm p-4 relative flex flex-col"
          style={{ backgroundColor: element.color }}
        >
          {isEditing ? (
            <textarea
              ref={inputRef}
              value={element.text}
              onChange={handleChange}
              onBlur={handleBlur}
              className="w-full h-full bg-transparent resize-none outline-none font-medium text-black/80"
              style={{ fontSize: `${Math.max(12, element.height / 10)}px` }}
              onPointerDown={e => e.stopPropagation()}
            />
          ) : (
            <div 
              className="w-full h-full overflow-hidden break-words font-medium text-black/80 whitespace-pre-wrap cursor-text"
              style={{ fontSize: `${Math.max(12, element.height / 10)}px` }}
            >
              {element.text || 'Double click to edit'}
            </div>
          )}
          <div className="absolute bottom-0 right-0 w-4 h-4 bg-black/5 rounded-tl-sm pointer-events-none" />
        </div>
      );
    }

    if (element.type === 'text') {
      return (
        <div className="w-full h-full p-2">
          {isEditing ? (
            <textarea
              ref={inputRef}
              value={element.text}
              onChange={handleChange}
              onBlur={handleBlur}
              className="w-full h-full bg-transparent resize-none outline-none font-bold text-foreground"
              style={{ fontSize: `${element.fontSize || 24}px` }}
              onPointerDown={e => e.stopPropagation()}
            />
          ) : (
            <div 
              className="w-full h-full overflow-hidden break-words font-bold text-foreground whitespace-pre-wrap cursor-text"
              style={{ fontSize: `${element.fontSize || 24}px`, color: element.color }}
            >
              {element.text || 'Double click to edit'}
            </div>
          )}
        </div>
      );
    }

    if (element.type === 'shape') {
      const isCircle = element.shapeType === 'ellipse';
      const isDiamond = element.shapeType === 'diamond';
      
      return (
        <div 
          className="w-full h-full relative flex items-center justify-center shadow-sm"
          style={{ 
            backgroundColor: element.color,
            borderRadius: isCircle ? '50%' : isDiamond ? '0' : '8px',
            transform: isDiamond ? 'rotate(45deg)' : 'none',
          }}
        >
          {isDiamond && (
            <div className="absolute inset-0 flex items-center justify-center -rotate-45 pointer-events-none">
              <span className="font-semibold text-black/70">Shape</span>
            </div>
          )}
          {!isDiamond && (
            <span className="font-semibold text-black/70">Shape</span>
          )}
        </div>
      );
    }

    if (element.type === 'image') {
      return (
        <div className="w-full h-full rounded-lg overflow-hidden shadow-md">
          <img
            src={element.src}
            alt={element.alt || 'Image'}
            className="w-full h-full object-cover pointer-events-none"
            draggable={false}
          />
        </div>
      );
    }
  };

  const resizeHandles = [
    { key: 'tl', className: '-top-1.5 -left-1.5 cursor-nwse-resize' },
    { key: 'tr', className: '-top-1.5 -right-1.5 cursor-nesw-resize' },
    { key: 'bl', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
    { key: 'br', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
    { key: 'tm', className: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { key: 'bm', className: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { key: 'ml', className: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
    { key: 'mr', className: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
  ];

  return (
    <div
      className={`absolute select-none group will-change-transform ${isSelected ? 'z-10' : 'z-0'}`}
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
      }}
      onPointerDown={(e) => onPointerDown(e, element.id)}
      onDoubleClick={handleDoubleClick}
      data-testid={`element-${element.type}-${element.id}`}
    >
      {renderContent()}

      {isSelected && (
        <div className="absolute -inset-1 border-2 border-primary rounded pointer-events-none" />
      )}
      
      {isSelected && (
        <>
          {resizeHandles.map(h => (
            <div
              key={h.key}
              className={`absolute w-3 h-3 bg-white border-2 border-primary rounded-full ${h.className}`}
              data-handle={h.key}
            />
          ))}
        </>
      )}
    </div>
  );
}

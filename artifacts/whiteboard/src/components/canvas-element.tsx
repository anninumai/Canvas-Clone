import { useState, useRef, useEffect } from 'react';
import { BoardElement, Camera, ELEMENT_COLORS } from '@/lib/types';
import {
  ArrowUpToLine, ArrowDownToLine, ArrowUp, ArrowDown, Trash2, Copy, Plus
} from 'lucide-react';

interface CanvasElementProps {
  element: BoardElement;
  isSelected: boolean;
  camera: Camera;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onDoubleClick: (id: string) => void;
  onTextChange: (id: string, newText: string) => void;
  onFrameTitleBoxChange?: (id: string, text: string) => void;
  onFrameTitleBoxColorChange?: (id: string, color: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

export function CanvasElement({ 
  element, isSelected, camera, onPointerDown, onDoubleClick, onTextChange,
  onFrameTitleBoxChange, onFrameTitleBoxColorChange,
  onBringToFront, onSendToBack, onBringForward, onSendBackward, onDelete, onDuplicate
}: CanvasElementProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingTitleBox, setEditingTitleBox] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const captionInputRef = useRef<HTMLInputElement>(null);
  const titleBoxInputRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.setSelectionRange(inputRef.current.value.length, inputRef.current.value.length);
    }
    if (isEditing && captionInputRef.current) {
      captionInputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    if (editingTitleBox && titleBoxInputRef.current) {
      titleBoxInputRef.current.focus();
    }
  }, [editingTitleBox]);

  useEffect(() => {
    if (!contextMenu.visible) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu({ visible: false, x: 0, y: 0 });
      }
    };
    window.addEventListener('pointerdown', handleClick);
    return () => window.removeEventListener('pointerdown', handleClick);
  }, [contextMenu.visible]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const closeMenu = () => setContextMenu({ visible: false, x: 0, y: 0 });

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    onDoubleClick(element.id);
  };

  const handleBlur = () => {
    setIsEditing(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onTextChange(element.id, e.target.value);
  };

  const handleCaptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    if (element.type === 'frame') {
      const titleBoxColor = element.titleBoxColor || '#Fef08a';
      const hasTitleBox = element.titleBoxText !== undefined;
      const titleBoxHeight = 60;

      return (
        <div className="w-full h-full flex flex-col">
          <div className="flex items-center h-8 px-3 shrink-0">
            {isEditing ? (
              <input
                ref={captionInputRef}
                type="text"
                value={element.title}
                onChange={(e) => onTextChange(element.id, e.target.value)}
                onBlur={handleBlur}
                className="text-sm font-semibold bg-transparent outline-none text-foreground w-full"
                onPointerDown={e => e.stopPropagation()}
                autoFocus
              />
            ) : (
              <span className="text-sm font-semibold text-foreground truncate">
                {element.title || 'Frame'}
              </span>
            )}
          </div>
          <div
            className="flex-1 rounded-xl border-2 border-border/50 bg-muted/30 relative flex flex-col"
            style={{ backgroundColor: element.color === 'transparent' ? undefined : `${element.color}15` }}
          >
            <div className="flex-1" />
            {hasTitleBox ? (
              <div
                className="mx-3 mb-3 rounded-lg px-4 py-3 shadow-sm border border-black/5 relative group/titlebox"
                style={{ backgroundColor: titleBoxColor, minHeight: `${titleBoxHeight}px` }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingTitleBox(true);
                }}
              >
                {editingTitleBox ? (
                  <textarea
                    ref={titleBoxInputRef}
                    value={element.titleBoxText || ''}
                    onChange={(e) => onFrameTitleBoxChange?.(element.id, e.target.value)}
                    onBlur={() => setEditingTitleBox(false)}
                    className="w-full bg-transparent resize-none outline-none text-black/80 font-medium text-base"
                    style={{ minHeight: '36px' }}
                    onPointerDown={e => e.stopPropagation()}
                  />
                ) : (
                  <div className="text-black/80 font-medium text-base whitespace-pre-wrap break-words">
                    {element.titleBoxText || 'Double click to edit...'}
                  </div>
                )}
                {isSelected && !editingTitleBox && (
                  <div className="absolute -top-2 -right-2 flex gap-0.5 opacity-0 group-hover/titlebox:opacity-100 transition-opacity">
                    {ELEMENT_COLORS.slice(0, 6).map(c => (
                      <button
                        key={c}
                        className={`w-4 h-4 rounded-full border shadow-sm hover:scale-125 transition-transform ${titleBoxColor === c ? 'ring-1 ring-black/30' : 'border-black/10'}`}
                        style={{ backgroundColor: c }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onFrameTitleBoxColorChange?.(element.id, c);
                        }}
                        onPointerDown={e => e.stopPropagation()}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              isSelected && (
                <button
                  className="mx-3 mb-3 rounded-lg px-4 py-2 border-2 border-dashed border-border/60 text-muted-foreground text-sm flex items-center justify-center gap-2 hover:bg-muted/40 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFrameTitleBoxChange?.(element.id, '');
                  }}
                  onPointerDown={e => e.stopPropagation()}
                >
                  <Plus className="w-4 h-4" />
                  Add title box
                </button>
              )
            )}
          </div>
        </div>
      );
    }

    if (element.type === 'image') {
      const hasCaption = element.caption !== undefined && element.caption !== '';
      const captionHeight = 44;
      const imgHeight = (hasCaption || isEditing) ? element.height - captionHeight : element.height;

      return (
        <div className="w-full h-full flex flex-col rounded-xl overflow-hidden shadow-md bg-card border border-border/40">
          <div className="flex-1 min-h-0 overflow-hidden">
            <img
              src={element.src}
              alt={element.alt || 'Image'}
              className="w-full h-full object-cover pointer-events-none"
              style={{ height: `${Math.max(30, imgHeight)}px` }}
              draggable={false}
            />
          </div>
          {(hasCaption || isEditing) && (
            <div className="px-3 py-2 bg-card border-t border-border/30 flex items-center justify-center" style={{ height: `${captionHeight}px` }}>
              {isEditing ? (
                <input
                  ref={captionInputRef}
                  type="text"
                  value={element.caption || ''}
                  onChange={handleCaptionChange}
                  onBlur={handleBlur}
                  placeholder="Add a caption..."
                  className="w-full text-center text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
                  onPointerDown={e => e.stopPropagation()}
                  autoFocus
                  data-testid="input-image-caption"
                />
              ) : (
                <span className="text-sm text-foreground text-center truncate w-full">
                  {element.caption}
                </span>
              )}
            </div>
          )}
          {!hasCaption && !isEditing && (
            <div className="absolute bottom-0 left-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity px-3 py-2 bg-card/90 backdrop-blur-sm border-t border-border/30 flex items-center justify-center rounded-b-xl" style={{ height: `${captionHeight}px` }}>
              <span className="text-xs text-muted-foreground">Double click to add caption</span>
            </div>
          )}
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

  const menuItems = [
    { label: 'Bring to Front', icon: ArrowUpToLine, action: () => { onBringToFront(element.id); closeMenu(); } },
    { label: 'Bring Forward', icon: ArrowUp, action: () => { onBringForward(element.id); closeMenu(); } },
    { label: 'Send Backward', icon: ArrowDown, action: () => { onSendBackward(element.id); closeMenu(); } },
    { label: 'Send to Back', icon: ArrowDownToLine, action: () => { onSendToBack(element.id); closeMenu(); } },
    { label: 'divider', icon: null, action: () => {} },
    { label: 'Duplicate', icon: Copy, action: () => { onDuplicate(element.id); closeMenu(); } },
    { label: 'Delete', icon: Trash2, action: () => { onDelete(element.id); closeMenu(); }, destructive: true },
  ];

  return (
    <>
      <div
        className={`absolute select-none group will-change-transform`}
        style={{
          left: element.x,
          top: element.y,
          width: element.width,
          height: element.height,
          zIndex: isSelected ? 999 : undefined,
        }}
        onPointerDown={(e) => onPointerDown(e, element.id)}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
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

      {contextMenu.visible && (
        <div
          ref={menuRef}
          className="fixed z-[9999] bg-card/98 backdrop-blur-lg rounded-xl shadow-xl shadow-black/10 border border-border/60 py-1.5 min-w-[180px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onPointerDown={e => e.stopPropagation()}
          data-testid="context-menu"
        >
          {menuItems.map((item, i) => {
            if (item.label === 'divider') {
              return <div key={i} className="h-px bg-border/50 my-1.5 mx-2" />;
            }
            const Icon = item.icon!;
            return (
              <button
                key={item.label}
                className={`w-full flex items-center gap-3 px-3 py-1.5 text-sm transition-colors hover:bg-muted/60 ${
                  (item as any).destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground'
                }`}
                onClick={item.action}
                data-testid={`context-menu-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

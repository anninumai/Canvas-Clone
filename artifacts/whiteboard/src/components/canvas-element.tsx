import { useState, useRef, useEffect } from 'react';
import { BoardElement, Camera, DreamPeriod, TITLE_BOX_COLORS } from '@/lib/types';
import {
  ArrowUpToLine, ArrowDownToLine, ArrowUp, ArrowDown, Trash2, Copy, Group, Ungroup, Calendar, X
} from 'lucide-react';

interface CanvasElementProps {
  element: BoardElement;
  isSelected: boolean;
  camera: Camera;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onDoubleClick: (id: string) => void;
  onTextChange: (id: string, newText: string) => void;
  onCaptionColorChange?: (id: string, color: string) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onBringForward: (id: string) => void;
  onSendBackward: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onGroup?: () => void;
  onUngroup?: (groupId: string) => void;
  multipleSelected?: boolean;
  periods?: DreamPeriod[];
  onLinkPeriod?: (elementId: string, periodId: string | null) => void;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

export function CanvasElement({ 
  element, isSelected, camera, onPointerDown, onDoubleClick, onTextChange,
  onCaptionColorChange,
  onBringToFront, onSendToBack, onBringForward, onSendBackward, onDelete, onDuplicate,
  onGroup, onUngroup, multipleSelected, periods = [], onLinkPeriod
}: CanvasElementProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const captionInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const periodPickerRef = useRef<HTMLDivElement>(null);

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
    if (!contextMenu.visible) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu({ visible: false, x: 0, y: 0 });
      }
    };
    window.addEventListener('pointerdown', handleClick);
    return () => window.removeEventListener('pointerdown', handleClick);
  }, [contextMenu.visible]);

  useEffect(() => {
    if (!showPeriodPicker) return;
    const handleClick = (e: MouseEvent) => {
      if (periodPickerRef.current && !periodPickerRef.current.contains(e.target as Node)) {
        setShowPeriodPicker(false);
      }
    };
    window.addEventListener('pointerdown', handleClick);
    return () => window.removeEventListener('pointerdown', handleClick);
  }, [showPeriodPicker]);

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
      const linkedPeriod = element.periodId ? periods.find(p => p.id === element.periodId) : null;
      const displayTitle = linkedPeriod ? linkedPeriod.title : (element.title || 'Frame');

      return (
        <div className="w-full h-full flex flex-col relative">
          <div className="flex items-center h-8 px-3 shrink-0 gap-1">
            {isEditing && !element.periodId ? (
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
              <>
                <span className={`text-sm font-semibold truncate ${linkedPeriod ? 'text-cyan-700' : 'text-foreground'}`}>
                  {displayTitle}
                </span>
                {linkedPeriod && (
                  <Calendar className="w-3 h-3 text-cyan-500 shrink-0" />
                )}
              </>
            )}
            {isSelected && (
              <button
                className="ml-auto shrink-0 w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 transition-colors"
                onPointerDown={e => e.stopPropagation()}
                onClick={e => { e.stopPropagation(); setShowPeriodPicker(!showPeriodPicker); }}
                title="Link to period"
              >
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
              </button>
            )}
          </div>
          <div
            className="flex-1 rounded-xl border-2 border-border/50 bg-muted/30"
            style={{
              backgroundColor: element.color === 'transparent' ? undefined : `${element.color}15`,
              borderColor: linkedPeriod ? 'rgb(6 182 212 / 0.3)' : undefined,
            }}
          />
          {showPeriodPicker && (
            <div
              ref={periodPickerRef}
              className="absolute top-8 left-0 z-[1000] bg-white rounded-xl shadow-2xl border border-gray-200 py-2 min-w-[180px]"
              style={{ transform: `scale(${1 / camera.zoom})`, transformOrigin: 'top left' }}
              onPointerDown={e => e.stopPropagation()}
            >
              <div className="px-3 py-1 text-xs text-gray-400 font-medium uppercase tracking-wide">Link to Period</div>
              {periods.length === 0 && (
                <div className="px-3 py-2 text-sm text-gray-400">No periods yet</div>
              )}
              {periods.map(p => (
                <button
                  key={p.id}
                  className={`w-full text-left px-3 py-1.5 text-sm hover:bg-cyan-50 transition-colors flex items-center gap-2 ${element.periodId === p.id ? 'bg-cyan-50 text-cyan-700 font-medium' : 'text-gray-700'}`}
                  onClick={() => {
                    onLinkPeriod?.(element.id, p.id);
                    setShowPeriodPicker(false);
                  }}
                >
                  <Calendar className="w-3 h-3 shrink-0" />
                  {p.title}
                  {element.periodId === p.id && <span className="ml-auto text-cyan-500">✓</span>}
                </button>
              ))}
              {element.periodId && (
                <>
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    className="w-full text-left px-3 py-1.5 text-sm text-red-500 hover:bg-red-50 transition-colors flex items-center gap-2"
                    onClick={() => {
                      onLinkPeriod?.(element.id, null);
                      setShowPeriodPicker(false);
                    }}
                  >
                    <X className="w-3 h-3" />
                    Unlink
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      );
    }

    if (element.type === 'image') {
      const hasCaption = element.caption !== undefined && element.caption !== '';
      const captionColor = element.captionColor || 'transparent';
      const hasCaptionColor = captionColor !== 'transparent';
      const captionHeight = 36;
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
            <div
              className="px-3 py-1.5 flex items-center"
              style={{
                height: `${captionHeight}px`,
                backgroundColor: hasCaptionColor ? captionColor : undefined,
              }}
            >
              {isEditing ? (
                <input
                  ref={captionInputRef}
                  type="text"
                  value={element.caption || ''}
                  onChange={handleCaptionChange}
                  onBlur={handleBlur}
                  placeholder="Add a caption..."
                  className="w-full text-sm bg-transparent outline-none text-black/80 placeholder:text-black/40 font-medium"
                  onPointerDown={e => e.stopPropagation()}
                  autoFocus
                />
              ) : (
                <span className="text-sm text-black/80 font-medium truncate w-full">
                  {element.caption}
                </span>
              )}
            </div>
          )}
          {!hasCaption && !isEditing && (
            <div className="absolute bottom-0 left-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 bg-card/90 backdrop-blur-sm border-t border-border/30 flex items-center rounded-b-xl" style={{ height: `${captionHeight}px` }}>
              <span className="text-xs text-muted-foreground">Double click to add caption</span>
            </div>
          )}
          {isSelected && hasCaption && (
            <div className="absolute -bottom-1 right-0 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {TITLE_BOX_COLORS.map(c => (
                <button
                  key={c}
                  className={`w-3.5 h-3.5 rounded-full border shadow-sm hover:scale-125 transition-transform ${captionColor === c ? 'ring-1 ring-black/30' : 'border-black/10'}`}
                  style={{ backgroundColor: c }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCaptionColorChange?.(element.id, captionColor === c ? 'transparent' : c);
                  }}
                  onPointerDown={e => e.stopPropagation()}
                />
              ))}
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

  const menuItems: any[] = [
    { label: 'Bring to Front', icon: ArrowUpToLine, action: () => { onBringToFront(element.id); closeMenu(); } },
    { label: 'Bring Forward', icon: ArrowUp, action: () => { onBringForward(element.id); closeMenu(); } },
    { label: 'Send Backward', icon: ArrowDown, action: () => { onSendBackward(element.id); closeMenu(); } },
    { label: 'Send to Back', icon: ArrowDownToLine, action: () => { onSendToBack(element.id); closeMenu(); } },
    { label: 'divider', icon: null, action: () => {} },
  ];

  if (onGroup && (multipleSelected || !element.groupId)) {
    menuItems.push({
      label: 'Group',
      icon: Group,
      action: () => { onGroup(); closeMenu(); },
    });
  }

  if (element.groupId && onUngroup) {
    menuItems.push({
      label: 'Ungroup',
      icon: Ungroup,
      action: () => { onUngroup(element.groupId!); closeMenu(); },
    });
  }

  if ((onGroup && (multipleSelected || !element.groupId)) || element.groupId) {
    menuItems.push({ label: 'divider2', icon: null, action: () => {} });
  }

  menuItems.push(
    { label: 'Duplicate', icon: Copy, action: () => { onDuplicate(element.id); closeMenu(); } },
    { label: 'Delete', icon: Trash2, action: () => { onDelete(element.id); closeMenu(); }, destructive: true },
  );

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
            if (item.label === 'divider' || item.label === 'divider2') {
              return <div key={i} className="h-px bg-border/50 my-1.5 mx-2" />;
            }
            const Icon = item.icon!;
            return (
              <button
                key={item.label}
                className={`w-full flex items-center gap-3 px-3 py-1.5 text-sm transition-colors hover:bg-muted/60 ${
                  item.destructive ? 'text-destructive hover:bg-destructive/10' : 'text-foreground'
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

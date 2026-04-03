import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'wouter';
import { BoardElement, ImageGroup, TITLE_BOX_COLORS } from '@/lib/types';

interface GroupTitleBoxProps {
  group: ImageGroup;
  groupElements: BoardElement[];
  isAnySelected: boolean;
  onUpdateGroup: (groupId: string, updates: Partial<ImageGroup>) => void;
}

export function GroupTitleBox({ group, groupElements, isAnySelected, onUpdateGroup }: GroupTitleBoxProps) {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  if (groupElements.length === 0) return null;

  const minX = Math.min(...groupElements.map(el => el.x));
  const maxX = Math.max(...groupElements.map(el => el.x + el.width));
  const maxY = Math.max(...groupElements.map(el => el.y + el.height));

  const boxWidth = Math.min(maxX - minX, 400);
  const centerX = (minX + maxX) / 2;
  const boxX = centerX - boxWidth / 2;
  const boxY = maxY + 12;

  const handleClick = () => {
    if (!isEditing && group.titleBoxText) {
      navigate(`/goal/${group.id}`);
    }
  };

  return (
    <div
      className="absolute group/gtb"
      style={{
        left: boxX,
        top: boxY,
        width: boxWidth,
        zIndex: 998,
      }}
      onPointerDown={e => e.stopPropagation()}
    >
      <div
        className={`rounded-lg px-4 py-2.5 shadow-sm border border-black/5 relative ${
          isEditing ? 'cursor-text' : group.titleBoxText ? 'cursor-pointer hover:shadow-md transition-shadow' : 'cursor-text'
        }`}
        style={{ backgroundColor: group.titleBoxColor }}
        onDoubleClick={() => setIsEditing(true)}
        onClick={handleClick}
      >
        {isEditing ? (
          <textarea
            ref={inputRef}
            value={group.titleBoxText}
            onChange={(e) => onUpdateGroup(group.id, { titleBoxText: e.target.value })}
            onBlur={() => setIsEditing(false)}
            className="w-full bg-transparent resize-none outline-none text-black/80 font-semibold text-sm"
            style={{ minHeight: '24px' }}
            placeholder="Write your goal..."
            onPointerDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <div className="text-black/80 font-semibold text-sm whitespace-pre-wrap break-words min-h-[24px]">
            {group.titleBoxText || 'Double click to write...'}
          </div>
        )}
        {isAnySelected && !isEditing && (
          <div className="absolute -top-2 -right-2 flex gap-0.5 opacity-0 group-hover/gtb:opacity-100 transition-opacity">
            {TITLE_BOX_COLORS.map(c => (
              <button
                key={c}
                className={`w-4 h-4 rounded-full border shadow-sm hover:scale-125 transition-transform ${group.titleBoxColor === c ? 'ring-1 ring-black/30' : 'border-black/10'}`}
                style={{ backgroundColor: c }}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateGroup(group.id, { titleBoxColor: c });
                }}
                onPointerDown={e => e.stopPropagation()}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

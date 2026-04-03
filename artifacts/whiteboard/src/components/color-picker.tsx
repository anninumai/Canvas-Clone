import React from 'react';
import { ELEMENT_COLORS, BoardElement } from '@/lib/types';

interface ColorPickerProps {
  elements: BoardElement[];
  selectedIds: string[];
  updateElements: (ids: string[], updates: Partial<BoardElement>) => void;
}

export function ColorPicker({ elements, selectedIds, updateElements }: ColorPickerProps) {
  if (selectedIds.length === 0) return null;

  // Find the selected element's color to show active state
  const selectedElements = elements.filter(el => selectedIds.includes(el.id));
  const currentColor = selectedElements.length > 0 ? selectedElements[0].color : null;

  return (
    <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-lg border border-border/50 p-2 flex flex-col gap-2 pointer-events-auto">
      <div className="text-xs font-semibold text-muted-foreground px-1 uppercase tracking-wider">Color</div>
      <div className="flex gap-1.5 flex-wrap w-40">
        {ELEMENT_COLORS.map(color => (
          <button
            key={color}
            className={`w-6 h-6 rounded-full border shadow-sm transition-transform hover:scale-110 ${currentColor === color ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'border-black/10'}`}
            style={{ backgroundColor: color }}
            onClick={() => updateElements(selectedIds, { color })}
            aria-label={`Select color ${color}`}
          />
        ))}
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import { Camera, TimelineTag } from '@/lib/types';
import { GoalTagInfo } from '@/hooks/use-timeline-tags';
import { Hash } from 'lucide-react';

interface TagSuggestionBarProps {
  timelineTags: TimelineTag[];
  goalTags: GoalTagInfo[];
  camera: Camera;
  onTagDragStart: (e: React.DragEvent, tagName: string, groupId: string | null) => void;
  onCreateTagInput: () => void;
}

export function TagSuggestionBar({ timelineTags, goalTags, camera, onTagDragStart, onCreateTagInput }: TagSuggestionBarProps) {
  const suggestions = useMemo(() => {
    const canvasLeft = -camera.x / camera.zoom;
    const canvasTop = -camera.y / camera.zoom;
    const canvasRight = canvasLeft + window.innerWidth / camera.zoom;
    const canvasBottom = canvasTop + window.innerHeight / camera.zoom;
    const margin = 200 / camera.zoom;

    const placedInView = timelineTags.filter(t =>
      t.x >= canvasLeft - margin && t.x <= canvasRight + margin &&
      t.y >= canvasTop - margin && t.y <= canvasBottom + margin
    );

    const placedTagNames = new Set(timelineTags.map(t => t.tag));

    const unplacedGoalTags = goalTags.filter(gt => !placedTagNames.has(gt.tag));

    const items: { tag: string; groupId: string | null; groupTitle: string | null; placed: boolean }[] = [];
    const seen = new Set<string>();

    placedInView.forEach(t => {
      if (seen.has(t.tag)) return;
      seen.add(t.tag);
      const goalInfo = goalTags.find(gt => gt.tag === t.tag);
      items.push({
        tag: t.tag,
        groupId: t.groupId,
        groupTitle: goalInfo?.groupTitle ?? null,
        placed: true,
      });
    });

    unplacedGoalTags.forEach(gt => {
      if (seen.has(gt.tag)) return;
      seen.add(gt.tag);
      items.push({
        tag: gt.tag,
        groupId: gt.groupId,
        groupTitle: gt.groupTitle,
        placed: false,
      });
    });

    return items;
  }, [timelineTags, goalTags, camera]);

  return (
    <div className="flex items-center gap-2 pointer-events-auto overflow-x-auto max-w-[60vw] py-1 px-2 scrollbar-hide">
      <button
        onClick={onCreateTagInput}
        className="shrink-0 w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
        title="Add #tag"
        data-testid="add-tag-btn"
      >
        <Hash className="w-3.5 h-3.5 text-gray-500" />
      </button>
      {suggestions.map(item => (
        <div
          key={item.tag}
          draggable
          onDragStart={e => onTagDragStart(e, item.tag, item.groupId)}
          className={`shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium cursor-grab active:cursor-grabbing select-none transition-all ${
            item.placed
              ? 'bg-cyan-100 text-cyan-700 border border-cyan-200'
              : 'bg-gray-100 text-gray-600 border border-gray-200 border-dashed'
          }`}
          title={item.groupTitle ? `${item.groupTitle}` : 'Drag to timeline'}
        >
          <span className="opacity-60">#</span>
          <span>{item.tag}</span>
          {item.groupTitle && (
            <span className="text-[10px] opacity-50 ml-1">{item.groupTitle}</span>
          )}
        </div>
      ))}
    </div>
  );
}

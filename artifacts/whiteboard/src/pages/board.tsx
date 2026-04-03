import { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { useBoard } from '@/hooks/use-board';
import { useTimeline } from '@/hooks/use-timeline';
import { useTimelineTags } from '@/hooks/use-timeline-tags';
import { Toolbar } from '@/components/toolbar';
import { ZoomControls } from '@/components/zoom-controls';
import { Canvas } from '@/components/canvas';
import { ColorPicker } from '@/components/color-picker';
import { Minimap } from '@/components/minimap';
import { TimelineControls } from '@/components/timeline-controls';
import { TagSuggestionBar } from '@/components/tag-suggestion-bar';
import { ImageElement, BoardElement, DreamPeriod, TimelineTag, MONTH_SPACING, TIMELINE_OFFSET_X, dateToMonthIndex, monthIndexToCanvas } from '@/lib/types';

export default function Board() {
  const {
    elements,
    imageGroups,
    selectedIds,
    camera,
    actionState,
    setCamera,
    setActionState,
    addElement,
    updateElement,
    updateElements,
    setSelectedIds,
    setElements,
    undo,
    redo,
    canUndo,
    canRedo,
    deleteSelected,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    groupSelectedImages,
    ungroupElements,
    updateImageGroup,
  } = useBoard();

  const {
    config: timelineConfig,
    activePeriod,
    toggleVisible: toggleTimeline,
    addPeriod,
    updatePeriod,
    deletePeriod,
    setActivePeriod,
  } = useTimeline();

  const {
    timelineTags,
    goalTags,
    groups: allGroups,
    addTag: addTimelineTag,
    updateTag: updateTimelineTag,
    deleteTag: deleteTimelineTag,
    refreshGoalData,
  } = useTimelineTags();

  const [showTagInput, setShowTagInput] = useState(false);
  const [tagInputValue, setTagInputValue] = useState('');
  const tagInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshGoalData();
  }, [refreshGoalData]);

  useEffect(() => {
    if (showTagInput && tagInputRef.current) {
      tagInputRef.current.focus();
    }
  }, [showTagInput]);

  const handleDropTag = useCallback((tagName: string, groupId: string | null, canvasX: number, canvasY: number) => {
    const existing = timelineTags.find(t => t.tag === tagName);
    if (existing) {
      updateTimelineTag(existing.id, { x: canvasX, y: canvasY, groupId: groupId ?? existing.groupId });
    } else {
      addTimelineTag({
        id: Math.random().toString(36).substring(7),
        tag: tagName,
        x: canvasX,
        y: canvasY,
        groupId,
      });
    }
  }, [timelineTags, updateTimelineTag, addTimelineTag]);

  const handleTagDragStart = useCallback((e: React.DragEvent, tagName: string, groupId: string | null) => {
    e.dataTransfer.setData('application/timeline-tag', JSON.stringify({ tagName, groupId }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleCreateTagFromInput = useCallback(() => {
    const val = tagInputValue.replace(/^#/, '').trim();
    if (!val) { setShowTagInput(false); return; }
    const cx = (window.innerWidth / 2 - camera.x) / camera.zoom;
    const cy = (window.innerHeight / 2 - camera.y) / camera.zoom;
    const offset = timelineTags.length * 60;
    addTimelineTag({
      id: Math.random().toString(36).substring(7),
      tag: val,
      x: cx + offset,
      y: cy - offset + 40,
      groupId: null,
    });
    setTagInputValue('');
    setShowTagInput(false);
  }, [tagInputValue, camera, addTimelineTag, timelineTags.length]);

  useEffect(() => {
    const frames = elements.filter(el => el.type === 'frame' && (el as any).periodId);
    let changed = false;
    frames.forEach(frame => {
      const f = frame as any;
      const period = timelineConfig.periods.find(p => p.id === f.periodId);
      if (period && f.title !== period.title) {
        updateElement(frame.id, { title: period.title } as any);
        changed = true;
      }
      if (!period && f.periodId) {
        updateElement(frame.id, { periodId: undefined } as any);
        changed = true;
      }
    });
  }, [timelineConfig.periods, elements, updateElement]);

  const handleNavigateToPeriod = useCallback((period: DreamPeriod) => {
    const startMi = dateToMonthIndex(period.startYear, period.startMonth);
    const endMi = dateToMonthIndex(period.endYear, period.endMonth, period.endDay);
    const midMi = (startMi + endMi) / 2;
    const center = monthIndexToCanvas(midMi);
    const spanMonths = endMi - startMi;
    const zoom = Math.min(1, Math.max(0.1, (window.innerWidth * 0.6) / (spanMonths * MONTH_SPACING)));
    setCamera({
      x: window.innerWidth / 2 - center.x * zoom,
      y: window.innerHeight / 2 - center.y * zoom,
      zoom,
    });
  }, [setCamera]);

  const viewportCenterYear = useMemo(() => {
    const canvasCenterX = (window.innerWidth / 2 - camera.x) / camera.zoom;
    const mi = (canvasCenterX - TIMELINE_OFFSET_X) / MONTH_SPACING;
    return 2026 + Math.floor(mi / 12);
  }, [camera]);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 400;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        const aspectRatio = w / h;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            w = maxDim;
            h = maxDim / aspectRatio;
          } else {
            h = maxDim;
            w = maxDim * aspectRatio;
          }
        }

        const cx = (window.innerWidth / 2 - camera.x) / camera.zoom;
        const cy = (window.innerHeight / 2 - camera.y) / camera.zoom;

        const newEl: ImageElement = {
          id: Math.random().toString(36).substring(7),
          type: 'image',
          x: cx - w / 2,
          y: cy - h / 2,
          width: w,
          height: h,
          color: 'transparent',
          src: dataUrl,
          alt: file.name,
          aspectRatio,
        };
        addElement(newEl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [addElement, camera]);

  const handleDeleteElement = useCallback((id: string) => {
    setElements((prev: BoardElement[]) => {
      const el = prev.find(e => e.id === id);
      const filtered = prev.filter(e => e.id !== id);
      if (el?.type === 'frame') {
        return filtered.map(e => e.parentId === id ? { ...e, parentId: undefined } : e) as BoardElement[];
      }
      return filtered;
    });
    setSelectedIds((prev: string[]) => prev.filter(sid => sid !== id));
  }, [setElements, setSelectedIds]);

  const handleDuplicate = useCallback((id: string) => {
    const el = elements.find(e => e.id === id);
    if (!el) return;
    const newEl = {
      ...el,
      id: Math.random().toString(36).substring(7),
      x: el.x + 20,
      y: el.y + 20,
    };
    addElement(newEl);
  }, [elements, addElement]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      if ((e.key === 'Delete' || e.key === 'Backspace')) {
        deleteSelected();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        redo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
        e.preventDefault();
        groupSelectedImages();
      }
      if (e.key === 'v') setActionState({ type: 'idle' });
      if (e.key === 's') setActionState({ type: 'creating', elementType: 'sticky', color: '#Fef08a' });
      if (e.key === 't') setActionState({ type: 'creating', elementType: 'text', color: '#000000' });
      if (e.key === 'f') setActionState({ type: 'creating', elementType: 'frame', color: '#f3f4f6' });
      if (e.key === '#') {
        e.preventDefault();
        setShowTagInput(true);
        setTagInputValue('#');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteSelected, undo, redo, setActionState, groupSelectedImages]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement)?.tagName)) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleImageUpload(file);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleImageUpload]);

  useEffect(() => {
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const files = e.dataTransfer?.files;
      if (!files) return;
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith('image/')) {
          handleImageUpload(files[i]);
          break;
        }
      }
    };
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('drop', handleDrop);
    window.addEventListener('dragover', handleDragOver);
    return () => {
      window.removeEventListener('drop', handleDrop);
      window.removeEventListener('dragover', handleDragOver);
    };
  }, [handleImageUpload]);

  return (
    <div className="w-full h-[100dvh] overflow-hidden bg-background relative select-none flex font-sans">
      <Canvas 
        elements={elements}
        imageGroups={imageGroups}
        selectedIds={selectedIds}
        camera={camera}
        actionState={actionState}
        setCamera={setCamera}
        setActionState={setActionState}
        addElement={addElement}
        updateElement={updateElement}
        setSelectedIds={setSelectedIds}
        onBringToFront={bringToFront}
        onSendToBack={sendToBack}
        onBringForward={bringForward}
        onSendBackward={sendBackward}
        onDelete={handleDeleteElement}
        onDuplicate={handleDuplicate}
        onGroup={groupSelectedImages}
        onUngroup={ungroupElements}
        onUpdateGroup={updateImageGroup}
        timelineVisible={timelineConfig.visible}
        activePeriod={activePeriod}
        periods={timelineConfig.periods}
        timelineTags={timelineTags}
        onUpdateTimelineTag={updateTimelineTag}
        onDeleteTimelineTag={deleteTimelineTag}
        onDropTag={handleDropTag}
      />

      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4">
        <div className="flex justify-between items-start pointer-events-none">
          <div className="flex flex-col gap-4 items-start">
            <div className="flex items-center gap-3">
              <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-sm border border-border/50 p-2 flex items-center gap-2 pointer-events-auto">
                <div className="w-3 h-3 rounded-full bg-primary/20 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                </div>
                <span className="font-semibold text-sm px-2">Infinite Board</span>
              </div>

              {timelineConfig.visible && (
                <TagSuggestionBar
                  timelineTags={timelineTags}
                  goalTags={goalTags}
                  camera={camera}
                  onTagDragStart={handleTagDragStart}
                  onCreateTagInput={() => { setShowTagInput(true); setTagInputValue('#'); }}
                />
              )}
            </div>
            
            <ColorPicker 
              elements={elements} 
              selectedIds={selectedIds} 
              updateElements={updateElements} 
            />
          </div>
          
          <div className="flex flex-col gap-4 items-end">
            <div className="flex items-center gap-2">
              {timelineConfig.visible && (
                <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-sm border border-border/50 px-3 py-1.5 pointer-events-auto">
                  <span className="text-lg font-bold text-cyan-600/70">{viewportCenterYear}</span>
                </div>
              )}
              <div className="pointer-events-auto">
                <TimelineControls
                  visible={timelineConfig.visible}
                  periods={timelineConfig.periods}
                  activePeriodId={timelineConfig.activePeriodId}
                  onToggleVisible={toggleTimeline}
                  onAddPeriod={addPeriod}
                  onUpdatePeriod={updatePeriod}
                  onDeletePeriod={deletePeriod}
                  onSetActivePeriod={setActivePeriod}
                  onNavigateToPeriod={handleNavigateToPeriod}
                />
              </div>
            </div>
            <ZoomControls camera={camera} setCamera={setCamera} />
            <Minimap elements={elements} camera={camera} setCamera={setCamera} />
          </div>
        </div>

        <div className="flex justify-center pointer-events-none pb-4">
          <Toolbar 
            actionState={actionState}
            setActionState={setActionState}
            undo={undo}
            redo={redo}
            canUndo={canUndo}
            canRedo={canRedo}
            onImageUpload={handleImageUpload}
          />
        </div>
      </div>
      {showTagInput && (
        <div className="absolute inset-0 z-50 flex items-center justify-center" onClick={() => setShowTagInput(false)}>
          <div
            className="bg-white rounded-2xl shadow-2xl border border-gray-200 px-4 py-3 flex items-center gap-2"
            onClick={e => e.stopPropagation()}
          >
            <span className="text-gray-400 text-lg">#</span>
            <input
              ref={tagInputRef}
              type="text"
              value={tagInputValue.replace(/^#/, '')}
              onChange={e => setTagInputValue('#' + e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleCreateTagFromInput();
                if (e.key === 'Escape') setShowTagInput(false);
              }}
              className="outline-none text-lg font-medium min-w-[200px]"
              placeholder="tag name..."
            />
            <button
              className="px-3 py-1 bg-cyan-500 text-white text-sm rounded-lg hover:bg-cyan-600 transition-colors"
              onClick={handleCreateTagFromInput}
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

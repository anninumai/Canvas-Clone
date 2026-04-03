import { useEffect, useCallback } from 'react';
import { useBoard } from '@/hooks/use-board';
import { Toolbar } from '@/components/toolbar';
import { ZoomControls } from '@/components/zoom-controls';
import { Canvas } from '@/components/canvas';
import { ColorPicker } from '@/components/color-picker';
import { Minimap } from '@/components/minimap';
import { ImageElement, BoardElement } from '@/lib/types';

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
      />

      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4">
        <div className="flex justify-between items-start pointer-events-none">
          <div className="flex flex-col gap-4 items-start">
            <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-sm border border-border/50 p-2 flex items-center gap-2 pointer-events-auto">
              <div className="w-3 h-3 rounded-full bg-primary/20 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              </div>
              <span className="font-semibold text-sm px-2">Infinite Board</span>
            </div>
            
            <ColorPicker 
              elements={elements} 
              selectedIds={selectedIds} 
              updateElements={updateElements} 
            />
          </div>
          
          <div className="flex flex-col gap-4 items-end">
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
    </div>
  );
}

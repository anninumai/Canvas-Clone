import React, { useEffect } from 'react';
import { useBoard } from '@/hooks/use-board';
import { Toolbar } from '@/components/toolbar';
import { ZoomControls } from '@/components/zoom-controls';
import { Canvas } from '@/components/canvas';
import { ColorPicker } from '@/components/color-picker';
import { Minimap } from '@/components/minimap';

export default function Board() {
  const {
    elements,
    selectedIds,
    camera,
    actionState,
    setCamera,
    setActionState,
    addElement,
    updateElement,
    updateElements,
    setSelectedIds,
    undo,
    redo,
    canUndo,
    canRedo,
    deleteSelected
  } = useBoard();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        deleteSelected();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        redo();
      }
      if (e.key === 'v') setActionState({ type: 'idle' });
      if (e.key === 's') setActionState({ type: 'creating', elementType: 'sticky', color: '#Fef08a' });
      if (e.key === 't') setActionState({ type: 'creating', elementType: 'text', color: '#000000' });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteSelected, undo, redo, setActionState]);

  return (
    <div className="w-full h-[100dvh] overflow-hidden bg-background relative select-none flex font-sans">
      {/* Main Canvas Area */}
      <Canvas 
        elements={elements}
        selectedIds={selectedIds}
        camera={camera}
        actionState={actionState}
        setCamera={setCamera}
        setActionState={setActionState}
        addElement={addElement}
        updateElement={updateElement}
        setSelectedIds={setSelectedIds}
      />

      {/* Floating UI Elements */}
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4">
        {/* Top Header / Tools */}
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

        {/* Bottom Toolbar */}
        <div className="flex justify-center pointer-events-none pb-4">
          <Toolbar 
            actionState={actionState}
            setActionState={setActionState}
            undo={undo}
            redo={redo}
            canUndo={canUndo}
            canRedo={canRedo}
          />
        </div>
      </div>
    </div>
  );
}

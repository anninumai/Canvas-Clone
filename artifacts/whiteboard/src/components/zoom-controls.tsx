import React from 'react';
import { Camera } from '@/lib/types';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ZoomControlsProps {
  camera: Camera;
  setCamera: React.Dispatch<React.SetStateAction<Camera>>;
}

export function ZoomControls({ camera, setCamera }: ZoomControlsProps) {
  const handleZoomIn = () => {
    setCamera(prev => ({ ...prev, zoom: Math.min(prev.zoom * 1.5, 5) }));
  };

  const handleZoomOut = () => {
    setCamera(prev => ({ ...prev, zoom: Math.max(prev.zoom / 1.5, 0.02) }));
  };

  const handleFit = () => {
    setCamera({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-md border border-border/50 flex items-center p-1 pointer-events-auto">
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={handleZoomOut}>
        <ZoomOut className="h-4 w-4" />
      </Button>
      <div className="w-12 text-center text-xs font-medium cursor-pointer hover:bg-muted py-1 rounded" onClick={handleFit}>
        {Math.round(camera.zoom * 100)}%
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={handleZoomIn}>
        <ZoomIn className="h-4 w-4" />
      </Button>
    </div>
  );
}

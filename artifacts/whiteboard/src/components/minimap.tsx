import React from 'react';
import { BoardElement, Camera } from '@/lib/types';

interface MinimapProps {
  elements: BoardElement[];
  camera: Camera;
  setCamera: React.Dispatch<React.SetStateAction<Camera>>;
}

export function Minimap({ elements, camera, setCamera }: MinimapProps) {
  // Fixed size for minimap
  const width = 200;
  const height = 150;

  // Find bounds of all elements
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  
  elements.forEach(el => {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + el.width);
    maxY = Math.max(maxY, el.y + el.height);
  });

  // If no elements, set a default view area
  if (elements.length === 0) {
    minX = 0; minY = 0; maxX = 1000; maxY = 1000;
  }

  // Add some padding
  const padding = 200;
  minX -= padding;
  minY -= padding;
  maxX += padding;
  maxY += padding;

  const mapWidth = maxX - minX;
  const mapHeight = maxY - minY;

  // Scale factors
  const scaleX = width / mapWidth;
  const scaleY = height / mapHeight;
  const scale = Math.min(scaleX, scaleY);

  // Viewport rect
  const viewportWidth = window.innerWidth / camera.zoom;
  const viewportHeight = window.innerHeight / camera.zoom;
  
  const viewportX = (-camera.x / camera.zoom) - minX;
  const viewportY = (-camera.y / camera.zoom) - minY;

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert minimap click to canvas coordinates
    const targetCanvasX = (clickX / scale) + minX;
    const targetCanvasY = (clickY / scale) + minY;

    // Center viewport on click
    setCamera({
      ...camera,
      x: -(targetCanvasX * camera.zoom) + window.innerWidth / 2,
      y: -(targetCanvasY * camera.zoom) + window.innerHeight / 2
    });
  };

  return (
    <div className="bg-card/95 backdrop-blur-md rounded-xl shadow-lg border border-border/50 overflow-hidden pointer-events-auto flex flex-col">
      <div className="px-3 py-1.5 bg-muted/50 border-b border-border/50 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
        Minimap
      </div>
      <div 
        className="relative cursor-pointer bg-black/5"
        style={{ width, height }}
        onClick={handleMinimapClick}
      >
        {/* Render simplified elements */}
        {elements.map(el => (
          <div
            key={el.id}
            className="absolute rounded-sm border border-black/10"
            style={{
              left: (el.x - minX) * scale,
              top: (el.y - minY) * scale,
              width: Math.max(el.width * scale, 2),
              height: Math.max(el.height * scale, 2),
              backgroundColor: el.color
            }}
          />
        ))}

        {/* Viewport indicator */}
        <div
          className="absolute border border-primary/50 bg-primary/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.1)] transition-all duration-100 ease-linear pointer-events-none"
          style={{
            left: viewportX * scale,
            top: viewportY * scale,
            width: viewportWidth * scale,
            height: viewportHeight * scale,
          }}
        />
      </div>
    </div>
  );
}

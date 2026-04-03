import { useRef } from 'react';
import { ElementType, ShapeType, ELEMENT_COLORS } from '@/lib/types';
import { 
  Square, Circle, Triangle, Type, 
  StickyNote, MousePointer2, Minus, Undo, Redo,
  ImagePlus, Frame
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ToolbarProps {
  actionState: any;
  setActionState: (state: any) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onImageUpload?: (file: File) => void;
}

export function Toolbar({ actionState, setActionState, undo, redo, canUndo, canRedo, onImageUpload }: ToolbarProps) {
  const isCreating = actionState.type === 'creating';
  const currentType = isCreating ? actionState.elementType : null;
  const currentShape = isCreating ? actionState.shapeType : null;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setCreating = (elementType: ElementType, shapeType?: ShapeType) => {
    setActionState({
      type: 'creating',
      elementType,
      shapeType,
      color: ELEMENT_COLORS[0]
    });
  };

  const setIdle = () => setActionState({ type: 'idle' });

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onImageUpload) {
      onImageUpload(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const ToolButton = ({ icon: Icon, active, onClick, tooltip, disabled }: any) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={active ? "default" : "ghost"}
          size="icon"
          className={`h-10 w-10 rounded-xl ${active ? 'shadow-sm' : ''}`}
          onClick={onClick}
          disabled={disabled}
        >
          <Icon className="h-5 w-5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={10}>
        <p>{tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );

  return (
    <div className="bg-card/95 backdrop-blur-md rounded-2xl shadow-xl shadow-black/5 border border-border/50 p-1.5 flex items-center gap-1.5 pointer-events-auto">
      <ToolButton 
        icon={MousePointer2} 
        active={actionState.type === 'idle' || actionState.type === 'selecting' || actionState.type === 'moving'} 
        onClick={setIdle}
        tooltip="Select (V)" 
      />
      
      <div className="w-px h-6 bg-border/50 mx-1" />

      <ToolButton 
        icon={StickyNote} 
        active={currentType === 'sticky'} 
        onClick={() => setCreating('sticky')}
        tooltip="Sticky Note (S)" 
      />
      
      <ToolButton 
        icon={Type} 
        active={currentType === 'text'} 
        onClick={() => setCreating('text')}
        tooltip="Text (T)" 
      />

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={currentType === 'shape' ? "default" : "ghost"}
            size="icon"
            className="h-10 w-10 rounded-xl"
          >
            <Square className="h-5 w-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" className="w-auto p-2 flex gap-2" align="center">
          <Button variant="ghost" size="icon" onClick={() => setCreating('shape', 'rectangle')} className={currentShape === 'rectangle' ? 'bg-muted' : ''}>
            <Square className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCreating('shape', 'ellipse')} className={currentShape === 'ellipse' ? 'bg-muted' : ''}>
            <Circle className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCreating('shape', 'diamond')} className={currentShape === 'diamond' ? 'bg-muted' : ''}>
            <Triangle className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCreating('shape', 'line')} className={currentShape === 'line' ? 'bg-muted' : ''}>
            <Minus className="h-5 w-5" />
          </Button>
        </PopoverContent>
      </Popover>

      <ToolButton
        icon={Frame}
        active={currentType === 'frame'}
        onClick={() => setCreating('frame')}
        tooltip="Frame (F)"
      />

      <ToolButton
        icon={ImagePlus}
        active={false}
        onClick={handleImageClick}
        tooltip="Insert Image (I)"
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        data-testid="input-image-upload"
      />

      <div className="w-px h-6 bg-border/50 mx-1" />

      <ToolButton 
        icon={Undo} 
        active={false} 
        onClick={undo}
        tooltip="Undo (Ctrl+Z)"
        disabled={!canUndo}
      />
      <ToolButton 
        icon={Redo} 
        active={false} 
        onClick={redo}
        tooltip="Redo (Ctrl+Y)"
        disabled={!canRedo}
      />
    </div>
  );
}

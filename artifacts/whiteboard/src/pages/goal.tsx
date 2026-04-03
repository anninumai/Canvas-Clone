import { useCallback, useEffect, useRef, useState } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useGoalPage } from '@/hooks/use-goal-page';
import { GoalImage, ALL_CANVAS_KEY } from '@/lib/types';
import { ArrowLeft, Star, Trash2, X } from 'lucide-react';

export default function GoalPage() {
  const [, params] = useRoute('/goal/:groupId');
  const [, navigate] = useLocation();
  const groupId = params?.groupId || '';

  const {
    goalData,
    group,
    tags,
    selectedTag,
    setSelectedTag,
    selectedImageId,
    setSelectedImageId,
    currentCanvas,
    setMemo,
    toggleStar,
    addImage,
    getImagePos,
    updateImagePosition,
    deleteImage,
    addTagToImage,
    removeTagFromImage,
    canvasImages,
  } = useGoalPage(groupId);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{ id: string; startX: number; startY: number; imgX: number; imgY: number } | null>(null);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 300;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = (maxDim / w) * h;
            w = maxDim;
          } else {
            w = (maxDim / h) * w;
            h = maxDim;
          }
        }
        addImage(dataUrl, w, h);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [addImage]);

  useEffect(() => {
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      const files = e.dataTransfer?.files;
      if (!files) return;
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith('image/')) {
          handleImageUpload(files[i]);
        }
      }
    };
    const handleDragOver = (e: DragEvent) => e.preventDefault();
    const el = canvasRef.current;
    if (el) {
      el.addEventListener('drop', handleDrop);
      el.addEventListener('dragover', handleDragOver);
      return () => {
        el.removeEventListener('drop', handleDrop);
        el.removeEventListener('dragover', handleDragOver);
      };
    }
  }, [handleImageUpload]);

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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedImageId) {
        deleteImage(selectedImageId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageId, deleteImage]);

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).id === 'goal-canvas-bg') {
      setSelectedImageId(null);
    }
  };

  const handleImagePointerDown = (e: React.PointerEvent, img: GoalImage) => {
    e.stopPropagation();
    setSelectedImageId(img.id);
    const pos = getImagePos(img);
    setDragging({
      id: img.id,
      startX: e.clientX,
      startY: e.clientY,
      imgX: pos.x,
      imgY: pos.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.startX;
    const dy = e.clientY - dragging.startY;
    updateImagePosition(dragging.id, dragging.imgX + dx, dragging.imgY + dy);
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const titleColor = group?.titleBoxColor || '#Fef08a';
  const titleText = group?.titleBoxText || 'Untitled Goal';
  const isTagCanvas = currentCanvas !== ALL_CANVAS_KEY;

  return (
    <div className="w-full h-[100dvh] flex flex-col bg-white overflow-hidden">
      <div className="shrink-0 border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center gap-4 mb-3">
          <button
            onClick={() => navigate('/')}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={toggleStar}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Star className={`w-5 h-5 ${goalData.isStarred ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400'}`} />
          </button>
          <h1
            className="text-xl font-bold text-gray-900 px-4 py-1.5 rounded-lg"
            style={{ backgroundColor: titleColor }}
          >
            {titleText}
          </h1>
          {isTagCanvas && (
            <span className="px-3 py-1 rounded-full text-sm font-bold bg-gray-900 text-white">
              #{currentCanvas}
            </span>
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                !selectedTag
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
              }`}
              onClick={() => setSelectedTag(null)}
            >
              All
            </button>
            {tags.map(tag => (
              <button
                key={tag}
                className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                  selectedTag === tag
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                }`}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="w-[320px] shrink-0 border-r border-gray-200 flex flex-col bg-white">
          <div className="p-4 flex-1 overflow-auto">
            <textarea
              value={goalData.memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder={"メモを書く...\n\n#タグ を使ってカテゴリを作成"}
              className="w-full h-full resize-none outline-none text-sm text-gray-800 leading-relaxed font-normal"
              style={{ minHeight: '300px' }}
            />
          </div>
        </div>

        <div
          ref={canvasRef}
          className="flex-1 relative overflow-hidden bg-gray-50"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div id="goal-canvas-bg" className="absolute inset-0" />

          {canvasImages.map(img => {
            const pos = getImagePos(img);
            return (
              <GoalImageCard
                key={img.id}
                image={img}
                posX={pos.x}
                posY={pos.y}
                isSelected={selectedImageId === img.id}
                availableTags={tags}
                isTagCanvas={isTagCanvas}
                onPointerDown={(e) => handleImagePointerDown(e, img)}
                onAddTag={(tag) => addTagToImage(img.id, tag)}
                onRemoveTag={(tag) => removeTagFromImage(img.id, tag)}
                onDelete={() => deleteImage(img.id)}
              />
            );
          })}

          {canvasImages.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-400">
                <p className="text-lg mb-2">画像をここにドラッグ&ドロップ</p>
                <p className="text-sm">またはクリップボードから貼り付け</p>
                {isTagCanvas && (
                  <p className="text-sm mt-2">#{currentCanvas} タグが自動で追加されます</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface GoalImageCardProps {
  image: GoalImage;
  posX: number;
  posY: number;
  isSelected: boolean;
  availableTags: string[];
  isTagCanvas: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onDelete: () => void;
}

function GoalImageCard({ image, posX, posY, isSelected, availableTags, isTagCanvas, onPointerDown, onAddTag, onRemoveTag, onDelete }: GoalImageCardProps) {
  const [showTagMenu, setShowTagMenu] = useState(false);

  const unusedTags = availableTags.filter(t => !image.tags.includes(t));

  return (
    <div
      className="absolute select-none group"
      style={{
        left: posX,
        top: posY,
        width: image.width,
        zIndex: isSelected ? 999 : undefined,
      }}
      onPointerDown={onPointerDown}
    >
      <div className={`rounded-xl overflow-hidden shadow-md border ${isSelected ? 'ring-2 ring-blue-500' : 'border-gray-200'}`}>
        <img
          src={image.src}
          alt=""
          className="w-full object-cover pointer-events-none"
          style={{ height: `${image.height}px` }}
          draggable={false}
        />
        {image.caption && (
          <div className="px-2 py-1 bg-white text-xs text-gray-600 text-center truncate">
            {image.caption}
          </div>
        )}
      </div>

      {!isTagCanvas && image.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {image.tags.map(tag => (
            <span
              key={tag}
              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200"
            >
              #{tag}
              {isSelected && (
                <button
                  className="ml-0.5 hover:text-red-500"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveTag(tag);
                  }}
                  onPointerDown={e => e.stopPropagation()}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {isSelected && (
        <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {unusedTags.length > 0 && (
            <div className="relative">
              <button
                className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shadow hover:bg-blue-600"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTagMenu(!showTagMenu);
                }}
                onPointerDown={e => e.stopPropagation()}
              >
                #
              </button>
              {showTagMenu && (
                <div
                  className="absolute top-8 right-0 bg-white rounded-lg shadow-lg border border-gray-200 py-1 min-w-[120px] z-50"
                  onPointerDown={e => e.stopPropagation()}
                >
                  {unusedTags.map(tag => (
                    <button
                      key={tag}
                      className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-100 text-gray-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddTag(tag);
                        setShowTagMenu(false);
                      }}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow hover:bg-red-600"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            onPointerDown={e => e.stopPropagation()}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback, useMemo } from 'react';
import { GoalPageData, GoalImage, ImageGroup, BoardElement, ImageElement, ALL_CANVAS_KEY } from '../lib/types';

const GOAL_PAGES_KEY = 'whiteboard-goal-pages';
const GROUPS_STORAGE_KEY = 'whiteboard-groups';
const BOARD_STORAGE_KEY = 'whiteboard-state';

function migrateImage(img: any): GoalImage {
  if (img.positions) return img as GoalImage;
  return {
    id: img.id,
    src: img.src,
    width: img.width,
    height: img.height,
    tags: img.tags || [],
    caption: img.caption,
    positions: { [ALL_CANVAS_KEY]: { x: img.x ?? 100, y: img.y ?? 100 } },
  };
}

export function useGoalPage(groupId: string) {
  const [goalData, setGoalDataState] = useState<GoalPageData>({
    groupId,
    memo: '',
    images: [],
    isStarred: false,
  });
  const [group, setGroup] = useState<ImageGroup | null>(null);
  const [boardImages, setBoardImages] = useState<GoalImage[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

  const currentCanvas = selectedTag ?? ALL_CANVAS_KEY;

  useEffect(() => {
    const savedPages = localStorage.getItem(GOAL_PAGES_KEY);
    if (savedPages) {
      try {
        const pages: GoalPageData[] = JSON.parse(savedPages);
        const found = pages.find(p => p.groupId === groupId);
        if (found) {
          setGoalDataState({
            ...found,
            images: found.images.map(migrateImage),
          });
        }
      } catch {}
    }
    const savedGroups = localStorage.getItem(GROUPS_STORAGE_KEY);
    if (savedGroups) {
      try {
        const groups: ImageGroup[] = JSON.parse(savedGroups);
        const found = groups.find(g => g.id === groupId);
        if (found) setGroup(found);
      } catch {}
    }
    const savedBoard = localStorage.getItem(BOARD_STORAGE_KEY);
    if (savedBoard) {
      try {
        const elements: BoardElement[] = JSON.parse(savedBoard);
        const groupImages = elements.filter(
          (el): el is ImageElement => el.type === 'image' && el.groupId === groupId
        );
        const converted: GoalImage[] = groupImages.map((el, i) => ({
          id: `board-${el.id}`,
          src: el.src,
          width: Math.min(el.width, 200),
          height: Math.min(el.height, 240),
          tags: [],
          caption: el.caption,
          positions: {
            [ALL_CANVAS_KEY]: {
              x: 20 + (i % 3) * 220,
              y: 20 + Math.floor(i / 3) * 260,
            },
          },
        }));
        setBoardImages(converted);
      } catch {}
    }
  }, [groupId]);

  const safeSave = useCallback((data: GoalPageData) => {
    try {
      const savedPages = localStorage.getItem(GOAL_PAGES_KEY);
      let pages: GoalPageData[] = [];
      if (savedPages) {
        try { pages = JSON.parse(savedPages); } catch {}
      }
      const idx = pages.findIndex(p => p.groupId === groupId);
      if (idx >= 0) {
        pages[idx] = data;
      } else {
        pages.push(data);
      }
      localStorage.setItem(GOAL_PAGES_KEY, JSON.stringify(pages));
    } catch (e) {
      console.warn('Failed to save goal page data', e);
    }
  }, [groupId]);

  const setGoalData = useCallback((updater: GoalPageData | ((prev: GoalPageData) => GoalPageData)) => {
    setGoalDataState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      safeSave(next);
      return next;
    });
  }, [safeSave]);

  const setMemo = useCallback((memo: string) => {
    setGoalData(prev => ({ ...prev, memo }));
  }, [setGoalData]);

  const toggleStar = useCallback(() => {
    setGoalData(prev => ({ ...prev, isStarred: !prev.isStarred }));
  }, [setGoalData]);

  const tags = useMemo(() => {
    const tagSet = new Set<string>();
    const regex = /#([^\s#]+)/g;
    let match;
    while ((match = regex.exec(goalData.memo)) !== null) {
      tagSet.add(match[1]);
    }
    return Array.from(tagSet);
  }, [goalData.memo]);

  const addImage = useCallback((src: string, width: number, height: number) => {
    const pos = {
      x: 20 + Math.random() * 200,
      y: 20 + Math.random() * 200,
    };
    const positions: Record<string, { x: number; y: number }> = {
      [ALL_CANVAS_KEY]: { ...pos },
    };
    if (currentCanvas !== ALL_CANVAS_KEY) {
      positions[currentCanvas] = { ...pos };
    }
    const newImg: GoalImage = {
      id: Math.random().toString(36).substring(7),
      src,
      width,
      height,
      tags: currentCanvas !== ALL_CANVAS_KEY ? [currentCanvas] : [],
      positions,
    };
    setGoalData(prev => ({ ...prev, images: [...prev.images, newImg] }));
  }, [setGoalData, currentCanvas]);

  const getImagePos = useCallback((img: GoalImage) => {
    return img.positions[currentCanvas] ?? img.positions[ALL_CANVAS_KEY] ?? { x: 50, y: 50 };
  }, [currentCanvas]);

  const updateImagePosition = useCallback((id: string, x: number, y: number) => {
    const canvas = currentCanvas;
    if (id.startsWith('board-')) {
      setBoardImages(prev => prev.map(img => {
        if (img.id !== id) return img;
        return { ...img, positions: { ...img.positions, [canvas]: { x, y } } };
      }));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => {
        if (img.id !== id) return img;
        return { ...img, positions: { ...img.positions, [canvas]: { x, y } } };
      }),
    }));
  }, [setGoalData, currentCanvas]);

  const deleteImage = useCallback((id: string) => {
    if (id.startsWith('board-')) {
      setBoardImages(prev => prev.filter(img => img.id !== id));
      setSelectedImageId(null);
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.filter(img => img.id !== id),
    }));
    setSelectedImageId(null);
  }, [setGoalData]);

  const addTagToImage = useCallback((imageId: string, tag: string) => {
    if (imageId.startsWith('board-')) {
      setBoardImages(prev => prev.map(img => {
        if (img.id !== imageId) return img;
        if (img.tags.includes(tag)) return img;
        const newTags = [...img.tags, tag];
        const newPositions = { ...img.positions };
        if (!newPositions[tag]) {
          const allPos = img.positions[currentCanvas] ?? img.positions[ALL_CANVAS_KEY] ?? { x: 50, y: 50 };
          newPositions[tag] = { ...allPos };
        }
        return { ...img, tags: newTags, positions: newPositions };
      }));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => {
        if (img.id !== imageId) return img;
        if (img.tags.includes(tag)) return img;
        const newTags = [...img.tags, tag];
        const newPositions = { ...img.positions };
        if (!newPositions[tag]) {
          const allPos = img.positions[currentCanvas] ?? img.positions[ALL_CANVAS_KEY] ?? { x: 50, y: 50 };
          newPositions[tag] = { ...allPos };
        }
        return { ...img, tags: newTags, positions: newPositions };
      }),
    }));
  }, [setGoalData, currentCanvas]);

  const removeTagFromImage = useCallback((imageId: string, tag: string) => {
    if (imageId.startsWith('board-')) {
      setBoardImages(prev => prev.map(img => {
        if (img.id !== imageId) return img;
        const newPositions = { ...img.positions };
        delete newPositions[tag];
        return { ...img, tags: img.tags.filter(t => t !== tag), positions: newPositions };
      }));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => {
        if (img.id !== imageId) return img;
        const newPositions = { ...img.positions };
        delete newPositions[tag];
        return { ...img, tags: img.tags.filter(t => t !== tag), positions: newPositions };
      }),
    }));
  }, [setGoalData]);

  const allImages = useMemo(() => {
    const goalImgIds = new Set(goalData.images.map(img => img.id));
    const uniqueBoardImages = boardImages.filter(img => !goalImgIds.has(img.id));
    return [...uniqueBoardImages, ...goalData.images];
  }, [goalData.images, boardImages]);

  const canvasImages = useMemo(() => {
    if (currentCanvas === ALL_CANVAS_KEY) return allImages;
    return allImages.filter(img => img.tags.includes(currentCanvas));
  }, [allImages, currentCanvas]);

  return {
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
  };
}

import { useState, useEffect, useCallback, useMemo } from 'react';
import { GoalPageData, GoalImage, ImageGroup, BoardElement, ImageElement } from '../lib/types';

const GOAL_PAGES_KEY = 'whiteboard-goal-pages';
const GROUPS_STORAGE_KEY = 'whiteboard-groups';
const BOARD_STORAGE_KEY = 'whiteboard-state';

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

  useEffect(() => {
    const savedPages = localStorage.getItem(GOAL_PAGES_KEY);
    if (savedPages) {
      try {
        const pages: GoalPageData[] = JSON.parse(savedPages);
        const found = pages.find(p => p.groupId === groupId);
        if (found) setGoalDataState(found);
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
          x: 20 + (i % 3) * 220,
          y: 20 + Math.floor(i / 3) * 260,
          width: Math.min(el.width, 200),
          height: Math.min(el.height, 240),
          tags: [],
          caption: el.caption,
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
    const newImg: GoalImage = {
      id: Math.random().toString(36).substring(7),
      src,
      x: 300 + Math.random() * 200,
      y: 50 + Math.random() * 200,
      width,
      height,
      tags: selectedTag ? [selectedTag] : [],
    };
    setGoalData(prev => ({ ...prev, images: [...prev.images, newImg] }));
  }, [setGoalData, selectedTag]);

  const updateImage = useCallback((id: string, updates: Partial<GoalImage>) => {
    if (id.startsWith('board-')) {
      setBoardImages(prev => prev.map(img => img.id === id ? { ...img, ...updates } : img));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => img.id === id ? { ...img, ...updates } : img),
    }));
  }, [setGoalData]);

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
        return { ...img, tags: [...img.tags, tag] };
      }));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => {
        if (img.id !== imageId) return img;
        if (img.tags.includes(tag)) return img;
        return { ...img, tags: [...img.tags, tag] };
      }),
    }));
  }, [setGoalData]);

  const removeTagFromImage = useCallback((imageId: string, tag: string) => {
    if (imageId.startsWith('board-')) {
      setBoardImages(prev => prev.map(img => {
        if (img.id !== imageId) return img;
        return { ...img, tags: img.tags.filter(t => t !== tag) };
      }));
      return;
    }
    setGoalData(prev => ({
      ...prev,
      images: prev.images.map(img => {
        if (img.id !== imageId) return img;
        return { ...img, tags: img.tags.filter(t => t !== tag) };
      }),
    }));
  }, [setGoalData]);

  const allImages = useMemo(() => {
    const goalImgIds = new Set(goalData.images.map(img => img.id));
    const uniqueBoardImages = boardImages.filter(img => !goalImgIds.has(img.id));
    return [...uniqueBoardImages, ...goalData.images];
  }, [goalData.images, boardImages]);

  const filteredImages = useMemo(() => {
    if (!selectedTag) return allImages;
    return allImages.filter(img => img.tags.includes(selectedTag));
  }, [allImages, selectedTag]);

  return {
    goalData,
    group,
    tags,
    selectedTag,
    setSelectedTag,
    selectedImageId,
    setSelectedImageId,
    setMemo,
    toggleStar,
    addImage,
    updateImage,
    deleteImage,
    addTagToImage,
    removeTagFromImage,
    filteredImages,
  };
}

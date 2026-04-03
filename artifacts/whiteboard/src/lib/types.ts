export type ElementType = 'sticky' | 'shape' | 'text' | 'image' | 'frame';
export type ShapeType = 'rectangle' | 'ellipse' | 'diamond' | 'arrow' | 'line';

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds extends Point, Size {}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  rotation?: number;
  isLocked?: boolean;
  parentId?: string;
  groupId?: string;
}

export interface StickyElement extends BaseElement {
  type: 'sticky';
  text: string;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeType: ShapeType;
  text?: string;
  strokeColor?: string;
  strokeWidth?: number;
  fillOpacity?: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  textAlign?: 'left' | 'center' | 'right';
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  alt?: string;
  aspectRatio?: number;
  caption?: string;
  captionColor?: string;
}

export interface FrameElement extends BaseElement {
  type: 'frame';
  title: string;
  periodId?: string;
}

export type BoardElement = StickyElement | ShapeElement | TextElement | ImageElement | FrameElement;

export interface ImageGroup {
  id: string;
  titleBoxText: string;
  titleBoxColor: string;
}

export interface GoalImage {
  id: string;
  src: string;
  width: number;
  height: number;
  tags: string[];
  caption?: string;
  positions: Record<string, { x: number; y: number }>;
}

export const ALL_CANVAS_KEY = '__all__';

export interface GoalPageData {
  groupId: string;
  memo: string;
  images: GoalImage[];
  isStarred?: boolean;
}

export interface DreamPeriod {
  id: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  endDay: number;
  title: string;
}

export interface TimelineConfig {
  visible: boolean;
  periods: DreamPeriod[];
  activePeriodId: string | null;
}

export const MONTH_SPACING = 400;
export const TIMELINE_BASE_YEAR = 2026;
export const TIMELINE_OFFSET_X = -500;
export const TIMELINE_OFFSET_Y = 1500;

export function monthIndexToCanvas(mi: number): { x: number; y: number } {
  return { 
    x: TIMELINE_OFFSET_X + mi * MONTH_SPACING, 
    y: TIMELINE_OFFSET_Y - mi * MONTH_SPACING 
  };
}

export function dateToMonthIndex(year: number, month: number, day: number = 1): number {
  const baseMonth = (year - TIMELINE_BASE_YEAR) * 12 + month;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return baseMonth + Math.min(day - 1, daysInMonth - 1) / daysInMonth;
}

export interface TimelineTag {
  id: string;
  tag: string;
  x: number;
  y: number;
  groupId: string | null;
}

export type ActionState =
  | { type: 'idle' }
  | { type: 'creating'; elementType: ElementType; shapeType?: ShapeType; color?: string }
  | { type: 'panning' }
  | { type: 'moving'; initialElements: BoardElement[]; startPos: Point }
  | { type: 'resizing'; elementId: string; handle: string; initialBounds: Bounds; startPos: Point }
  | { type: 'selecting'; startPos: Point; currentPos: Point };

export interface BoardState {
  elements: BoardElement[];
  selectedIds: string[];
  camera: Camera;
  actionState: ActionState;
}

export const ELEMENT_COLORS = [
  '#Fef08a', // Yellow
  '#fecdd3', // Pink
  '#bfdbfe', // Blue
  '#bbf7d0', // Green
  '#fed7aa', // Orange
  '#e9d5ff', // Purple
  '#ffffff', // White
  '#f3f4f6', // Gray
  '#1f2937', // Dark
];

export const TITLE_BOX_COLORS = [
  '#Fef08a', // Yellow
  '#fecdd3', // Pink
  '#bfdbfe', // Blue
  '#bbf7d0', // Green
  '#fed7aa', // Orange
  '#e9d5ff', // Purple
];

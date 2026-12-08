import { useEffect, useRef, useState, useCallback } from 'react';
import type React from 'react';
import type { ChartPoint, DrawingTool, MeasureDrawing, TrendlineDrawing } from './candlestickUtils';

interface UseCandlestickDrawingsParams {
  compact: boolean;
  chartTimeframe: string;
  symbol?: string;
  getPointFromClient: (clientX: number, clientY: number) => ChartPoint | null;
}

export function useCandlestickDrawings({
  compact,
  chartTimeframe,
  symbol,
  getPointFromClient,
}: UseCandlestickDrawingsParams) {
  const dragOriginPxRef = useRef<{ x: number; y: number } | null>(null);
  const draftStartRef = useRef<ChartPoint | null>(null);
  const draftEndRef = useRef<ChartPoint | null>(null);
  const activeToolRef = useRef<DrawingTool>(compact ? 'measure' : 'cursor');
  const isDraggingRef = useRef(false);
  const shiftMeasureActiveRef = useRef(false);

  const [activeTool, setActiveTool] = useState<DrawingTool>(compact ? 'measure' : 'cursor');
  const [trendlines, setTrendlines] = useState<TrendlineDrawing[]>([]);
  const [userHLines, setUserHLines] = useState<number[]>([]);
  const [measureBox, setMeasureBox] = useState<MeasureDrawing | null>(null);
  const [draftStart, setDraftStart] = useState<ChartPoint | null>(null);
  const [draftEnd, setDraftEnd] = useState<ChartPoint | null>(null);
  const [isShiftMeasuring, setIsShiftMeasuring] = useState(false);

  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);

  const resetDraft = useCallback(() => {
    draftStartRef.current = null;
    draftEndRef.current = null;
    setDraftStart(null);
    setDraftEnd(null);
    dragOriginPxRef.current = null;
    isDraggingRef.current = false;
    shiftMeasureActiveRef.current = false;
    setIsShiftMeasuring(false);
  }, []);

  const handleClearDrawings = useCallback(() => {
    setTrendlines([]);
    setUserHLines([]);
    setMeasureBox(null);
    resetDraft();
  }, [resetDraft]);

  const selectTool = useCallback((tool: DrawingTool) => {
    setActiveTool(tool);
    draftStartRef.current = null;
    draftEndRef.current = null;
    setDraftStart(null);
    setDraftEnd(null);
  }, []);

  useEffect(() => {
    handleClearDrawings();
  }, [chartTimeframe, symbol, handleClearDrawings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetDraft();
        setMeasureBox(null);
        if (!compact) setActiveTool('cursor');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compact, resetDraft]);

  useEffect(() => {
    const onWindowMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !draftStartRef.current) return;
      const pt = getPointFromClient(e.clientX, e.clientY);
      if (pt) {
        draftEndRef.current = pt;
        setDraftEnd(pt);
      }
    };

    const onWindowMouseUp = (e: MouseEvent) => {
      if (!isDraggingRef.current || !draftStartRef.current) return;
      const origin = dragOriginPxRef.current;
      const dist = origin ? Math.hypot(e.clientX - origin.x, e.clientY - origin.y) : 0;
      const startPt = draftStartRef.current;
      const endPt = getPointFromClient(e.clientX, e.clientY) ?? draftEndRef.current ?? startPt;

      isDraggingRef.current = false;
      dragOriginPxRef.current = null;

      const wasShiftMeasure = shiftMeasureActiveRef.current;
      shiftMeasureActiveRef.current = false;
      setIsShiftMeasuring(false);

      if (dist >= 5) {
        if (wasShiftMeasure || activeToolRef.current === 'measure') {
          setMeasureBox({ p1: startPt, p2: endPt });
        } else if (activeToolRef.current === 'trendline') {
          setTrendlines((prev) => [...prev, { id: `tl_${Date.now()}`, p1: startPt, p2: endPt }]);
        }
        draftStartRef.current = null;
        draftEndRef.current = null;
        setDraftStart(null);
        setDraftEnd(null);
      } else if (wasShiftMeasure) {
        draftStartRef.current = null;
        draftEndRef.current = null;
        setDraftStart(null);
        setDraftEnd(null);
      }
    };

    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, [getPointFromClient]);

  const handleStageMouseDownCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'cursor') return;
    if (e.button === 0 && e.shiftKey) {
      const pt = getPointFromClient(e.clientX, e.clientY);
      if (!pt) return;
      e.preventDefault();
      e.stopPropagation();
      shiftMeasureActiveRef.current = true;
      isDraggingRef.current = true;
      dragOriginPxRef.current = { x: e.clientX, y: e.clientY };
      draftStartRef.current = pt;
      draftEndRef.current = pt;
      setIsShiftMeasuring(true);
      setMeasureBox(null);
      setDraftStart(pt);
      setDraftEnd(pt);
    } else if (measureBox && e.button === 0 && !e.shiftKey) {
      setMeasureBox(null);
    }
  }, [activeTool, getPointFromClient, measureBox]);

  const handleOverlayMouseDown = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const pt = getPointFromClient(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === 'hline') {
      setUserHLines((prev) => [...prev, pt.price]);
      return;
    }

    if (activeTool === 'measure' || activeTool === 'trendline') {
      if (draftStartRef.current && !isDraggingRef.current) {
        if (activeTool === 'trendline') {
          setTrendlines((prev) => [...prev, { id: `tl_${Date.now()}`, p1: draftStartRef.current!, p2: pt }]);
        } else {
          setMeasureBox({ p1: draftStartRef.current, p2: pt });
        }
        draftStartRef.current = null;
        draftEndRef.current = null;
        setDraftStart(null);
        setDraftEnd(null);
        dragOriginPxRef.current = null;
        return;
      }

      isDraggingRef.current = true;
      dragOriginPxRef.current = { x: e.clientX, y: e.clientY };
      draftStartRef.current = pt;
      draftEndRef.current = pt;
      if (activeTool === 'measure') setMeasureBox(null);
      setDraftStart(pt);
      setDraftEnd(pt);
    }
  }, [activeTool, getPointFromClient]);

  const handleOverlayMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (!draftStartRef.current || isDraggingRef.current) return;
    const pt = getPointFromClient(e.clientX, e.clientY);
    if (pt) {
      draftEndRef.current = pt;
      setDraftEnd(pt);
    }
  }, [getPointFromClient]);

  const activeMeasure: MeasureDrawing | null =
    (activeTool === 'measure' || isShiftMeasuring) && draftStart && draftEnd
      ? { p1: draftStart, p2: draftEnd }
      : measureBox;

  const hasDrawings = trendlines.length > 0 || userHLines.length > 0 || measureBox !== null;
  const overlayInteractive = activeTool !== 'cursor' || isShiftMeasuring;

  return {
    activeTool,
    selectTool,
    trendlines,
    userHLines,
    draftStart,
    draftEnd,
    activeMeasure,
    hasDrawings,
    overlayInteractive,
    handleClearDrawings,
    handleStageMouseDownCapture,
    handleOverlayMouseDown,
    handleOverlayMouseMove,
  };
}

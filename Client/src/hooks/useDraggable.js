import { useState, useRef, useCallback, useEffect } from 'react';

const FAB_MARGIN = 8;
const FAB_SIZE = 52;

function clampPosition(pos) {
  if (typeof window === 'undefined') return pos;
  const maxRight = Math.max(FAB_MARGIN, window.innerWidth - FAB_SIZE - FAB_MARGIN);
  const maxBottom = Math.max(FAB_MARGIN, window.innerHeight - FAB_SIZE - FAB_MARGIN);
  return {
    bottom: Math.max(FAB_MARGIN, Math.min(maxBottom, pos.bottom)),
    right: Math.max(FAB_MARGIN, Math.min(maxRight, pos.right)),
  };
}

/**
 * Custom hook to make an element draggable with mouse and touch (Pointer Events).
 * Returns position + event handlers to attach to the draggable element.
 * Distinguishes between a click (< 5px movement) and a drag.
 */
const useDraggable = (initialBottom = 30, initialRight = 30) => {
  const [position, setPosition] = useState(() => {
    try {
      const saved = localStorage.getItem("chatbot_position");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.bottom === 'number' && typeof parsed?.right === 'number') {
          return clampPosition(parsed);
        }
      }
    } catch (error) {
      console.error("Failed to load chatbot position:", error);
    }
    return clampPosition({ bottom: initialBottom, right: initialRight });
  });

  const positionRef = useRef(position);
  positionRef.current = position;

  const isDragging = useRef(false);
  const wasDragged = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const startOffset = useRef({ bottom: 0, right: 0 });

  // Clamp position on mount and viewport resize/orientation change
  useEffect(() => {
    const syncBounds = () => setPosition(prev => clampPosition(prev));
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, []);

  const handlePointerDown = useCallback((e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDragging.current = true;
    wasDragged.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };
    startOffset.current = { ...positionRef.current };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!isDragging.current) return;
    const dx = e.clientX - startPos.current.x;
    const dy = e.clientY - startPos.current.y;

    if (!wasDragged.current && Math.hypot(dx, dy) > 5) {
      wasDragged.current = true;
    }

    if (!wasDragged.current) return;

    const updatedPos = clampPosition({
      bottom: startOffset.current.bottom - dy,
      right: startOffset.current.right - dx,
    });

    setPosition(updatedPos);
    try {
      localStorage.setItem("chatbot_position", JSON.stringify(updatedPos));
    } catch (error) {
      console.error("Failed to save chatbot position:", error);
    }
  }, []);

  const endDrag = useCallback((e) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  }, []);

  return {
    position,
    wasDragged,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    },
  };
};

export default useDraggable;

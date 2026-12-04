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
 * Custom hook to make an element draggable with mouse and touch (Capacitor WebView & Mobile browsers).
 * Uses non-passive window touchmove listeners for Android/iOS WebView reliability and Pointer Events for mouse.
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
  const dragMode = useRef(null); // 'touch' | 'mouse' | null
  const wasDragged = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const startOffset = useRef({ bottom: 0, right: 0 });

  const updateDraggedPosition = useCallback((clientX, clientY) => {
    const dx = clientX - startPos.current.x;
    const dy = clientY - startPos.current.y;

    if (!wasDragged.current && Math.hypot(dx, dy) > 5) {
      wasDragged.current = true;
    }

    if (!wasDragged.current) return false;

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
    return true;
  }, []);

  // Clamp position on mount and viewport resize/orientation change
  useEffect(() => {
    const syncBounds = () => setPosition(prev => clampPosition(prev));
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, []);

  // Window-level non-passive touch & pointer listeners for reliable dragging in Capacitor Android WebView
  useEffect(() => {
    const onWindowTouchMove = (e) => {
      if (!isDragging.current || dragMode.current !== 'touch' || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const moved = updateDraggedPosition(touch.clientX, touch.clientY);
      if (moved && e.cancelable) {
        e.preventDefault();
      }
    };

    const onWindowPointerMove = (e) => {
      if (!isDragging.current || dragMode.current !== 'mouse') return;
      updateDraggedPosition(e.clientX, e.clientY);
    };

    const onWindowEnd = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      dragMode.current = null;
    };

    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowEnd);
    window.addEventListener('touchcancel', onWindowEnd);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowEnd);
    window.addEventListener('pointercancel', onWindowEnd);

    return () => {
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowEnd);
      window.removeEventListener('touchcancel', onWindowEnd);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowEnd);
      window.removeEventListener('pointercancel', onWindowEnd);
    };
  }, [updateDraggedPosition]);

  const handleTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    dragMode.current = 'touch';
    isDragging.current = true;
    wasDragged.current = false;
    startPos.current = { x: touch.clientX, y: touch.clientY };
    startOffset.current = { ...positionRef.current };
  }, []);

  const handlePointerDown = useCallback((e) => {
    // Touch is handled by handleTouchStart + non-passive window touchmove for Android WebView reliability
    if (e.pointerType === 'touch') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragMode.current = 'mouse';
    isDragging.current = true;
    wasDragged.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };
    startOffset.current = { ...positionRef.current };
  }, []);

  return {
    position,
    wasDragged,
    handlers: {
      onTouchStart: handleTouchStart,
      onPointerDown: handlePointerDown,
    },
  };
};

export default useDraggable;

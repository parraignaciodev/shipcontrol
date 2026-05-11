import { useState, useEffect, useRef, useCallback } from 'react';

export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const useResizable = (
  initialWidth: number,
  initialHeight: number,
  initialX: number,
  initialY: number,
  onResizeEnd: (width: number, height: number, x: number, y: number) => void
) => {
  const [size, setSize] = useState({ width: initialWidth, height: initialHeight });
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [isResizing, setIsResizing] = useState(false);
  
  const startSize = useRef({ width: initialWidth, height: initialHeight });
  const startPos = useRef({ x: 0, y: 0 });
  const startWindowPos = useRef({ x: initialX, y: initialY });
  const directionRef = useRef<ResizeDirection | null>(null);

  const sizeRef = useRef({ width: initialWidth, height: initialHeight });
  const posRef = useRef({ x: initialX, y: initialY });

  useEffect(() => {
    if (!isResizing) {
      setSize({ width: initialWidth, height: initialHeight });
      setPosition({ x: initialX, y: initialY });
      sizeRef.current = { width: initialWidth, height: initialHeight };
      posRef.current = { x: initialX, y: initialY };
    }
  }, [initialWidth, initialHeight, initialX, initialY, isResizing]);

  const handleMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent, direction: ResizeDirection) => {
    e.stopPropagation();
    setIsResizing(true);
    directionRef.current = direction;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    startPos.current = { x: clientX, y: clientY };
    startSize.current = { ...sizeRef.current };
    startWindowPos.current = { ...posRef.current };
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isResizing || !directionRef.current) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - startPos.current.x;
    const deltaY = clientY - startPos.current.y;

    let newWidth = startSize.current.width;
    let newHeight = startSize.current.height;
    let newX = startWindowPos.current.x;
    let newY = startWindowPos.current.y;

    const minWidth = 300;
    const minHeight = 200;
    const maxWidth = window.innerWidth;
    const maxHeight = window.innerHeight - 48;

    const dir = directionRef.current;

    if (dir.includes('e')) {
      newWidth = Math.min(maxWidth - startWindowPos.current.x, Math.max(minWidth, startSize.current.width + deltaX));
    } else if (dir.includes('w')) {
      const tentativeWidth = startSize.current.width - deltaX;
      if (tentativeWidth >= minWidth) {
        newWidth = Math.min(maxWidth, tentativeWidth);
        newX = startWindowPos.current.x + (startSize.current.width - newWidth);
      } else {
        newWidth = minWidth;
        newX = startWindowPos.current.x + (startSize.current.width - minWidth);
      }
      newX = Math.max(0, newX);
    }

    if (dir.includes('s')) {
      newHeight = Math.min(maxHeight - startWindowPos.current.y, Math.max(minHeight, startSize.current.height + deltaY));
    } else if (dir.includes('n')) {
      const tentativeHeight = startSize.current.height - deltaY;
      if (tentativeHeight >= minHeight) {
        newHeight = Math.min(maxHeight, tentativeHeight);
        newY = startWindowPos.current.y + (startSize.current.height - newHeight);
      } else {
        newHeight = minHeight;
        newY = startWindowPos.current.y + (startSize.current.height - minHeight);
      }
      newY = Math.max(0, newY);
    }

    setSize({ width: newWidth, height: newHeight });
    setPosition({ x: newX, y: newY });
    
    sizeRef.current = { width: newWidth, height: newHeight };
    posRef.current = { x: newX, y: newY };
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    if (isResizing) {
      setIsResizing(false);
      directionRef.current = null;
      onResizeEnd(sizeRef.current.width, sizeRef.current.height, posRef.current.x, posRef.current.y);
    }
  }, [isResizing, onResizeEnd]);

  useEffect(() => {
    const onMouseMove = (e: Event) => handleMouseMove(e as unknown as MouseEvent);
    const onMouseUp = () => handleMouseUp();

    if (isResizing) {
      document.addEventListener('mousemove', onMouseMove, { passive: true });
      document.addEventListener('mouseup', onMouseUp);
      document.addEventListener('touchmove', onMouseMove, { passive: true });
      document.addEventListener('touchend', onMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('touchmove', onMouseMove);
      document.removeEventListener('touchend', onMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return { size, resizePos: position, isResizing, handleResizeStart: handleMouseDown };
};

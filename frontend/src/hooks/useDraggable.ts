import { useState, useEffect, useRef, useCallback } from 'react';
import type { RefObject } from 'react';

export const useDraggable = (
  handleRef: RefObject<HTMLElement | null>,
  initialX: number,
  initialY: number,
  onDragEnd: (x: number, y: number) => void,
  windowWidth: number,
  windowHeight: number,
  isOpen: boolean = true
) => {
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [isDragging, setIsDragging] = useState(false);
  const offset = useRef({ x: 0, y: 0 });
  const positionRef = useRef({ x: initialX, y: initialY });

  useEffect(() => {
    if (!isDragging) {
      setPosition({ x: initialX, y: initialY });
      positionRef.current = { x: initialX, y: initialY };
    }
  }, [initialX, initialY, isDragging, isOpen]);

  const handleMouseDown = useCallback((e: MouseEvent | TouchEvent) => {
    if ((e.target as HTMLElement).tagName.toLowerCase() === 'button' || (e.target as HTMLElement).closest('button')) {
      return;
    }
    setIsDragging(true);
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    offset.current = {
      x: clientX - positionRef.current.x,
      y: clientY - positionRef.current.y,
    };
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    let newX = clientX - offset.current.x;
    let newY = clientY - offset.current.y;
    
    const maxX = Math.max(0, window.innerWidth - windowWidth);
    const maxY = Math.max(0, window.innerHeight - 48 - windowHeight);
    
    newX = Math.max(0, Math.min(newX, maxX));
    newY = Math.max(0, Math.min(newY, maxY));
    
    setPosition({ x: newX, y: newY });
    positionRef.current = { x: newX, y: newY };
  }, [isDragging, windowWidth, windowHeight]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      onDragEnd(positionRef.current.x, positionRef.current.y);
    }
  }, [isDragging, onDragEnd]);

  useEffect(() => {
    const handleElement = handleRef.current;
    if (handleElement && isOpen) {
      handleElement.addEventListener('mousedown', handleMouseDown as EventListener);
      handleElement.addEventListener('touchstart', handleMouseDown as EventListener, { passive: true });
    }
    return () => {
      if (handleElement) {
        handleElement.removeEventListener('mousedown', handleMouseDown as EventListener);
        handleElement.removeEventListener('touchstart', handleMouseDown as EventListener);
      }
    };
  }, [handleRef, handleMouseDown, isOpen]);

  useEffect(() => {
    const onMouseMove = (e: Event) => handleMouseMove(e as unknown as MouseEvent);
    const onMouseUp = () => handleMouseUp();
    
    if (isDragging) {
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
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return { position, isDragging };
};

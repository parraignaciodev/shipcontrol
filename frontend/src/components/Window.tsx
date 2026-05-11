import React, { useRef } from 'react';
import { Minus, X } from 'lucide-react';
import { useWindowContext, type WindowState } from '../context/WindowContext';
import { useDraggable } from '../hooks/useDraggable';
import { useResizable, type ResizeDirection } from '../hooks/useResizable';

interface WindowProps {
  window: WindowState;
  children: React.ReactNode;
}

export const Window: React.FC<WindowProps> = ({ window: win, children }) => {
  const { closeWindow, minimizeWindow, focusWindow, moveWindow, resizeWindow } = useWindowContext();
  const handleRef = useRef<HTMLDivElement>(null);

  const { size, resizePos, isResizing, handleResizeStart } = useResizable(
    win.width,
    win.height,
    win.x,
    win.y,
    (w, h, x, y) => resizeWindow(win.id, w, h, x, y)
  );

  const { position, isDragging } = useDraggable(
    handleRef,
    win.x,
    win.y,
    (x, y) => moveWindow(win.id, x, y),
    size.width,
    size.height,
    win.isOpen
  );


  const displayX = isResizing ? resizePos.x : position.x;
  const displayY = isResizing ? resizePos.y : position.y;

  if (win.isMinimized || !win.isOpen) return null;

  return (
    <div
      onMouseDown={() => focusWindow(win.id)}
      style={{
        position: 'absolute',
        left: displayX,
        top: displayY,
        width: size.width,
        height: size.height,
        zIndex: win.zIndex,
      }}
      className={`flex flex-col bg-slate-900 border border-slate-700 rounded-lg shadow-2xl overflow-hidden transition-shadow ${isDragging || isResizing ? 'opacity-95 shadow-blue-500/20' : ''
        }`}
    >
      {/* Handlers de resize invisibles (Bordes) */}
      <div className="absolute top-0 left-0 w-full h-1.5 cursor-n-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'n')} />
      <div className="absolute bottom-0 left-0 w-full h-1.5 cursor-s-resize z-50" onMouseDown={(e) => handleResizeStart(e, 's')} />
      <div className="absolute top-0 left-0 w-1.5 h-full cursor-w-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'w')} />
      <div className="absolute top-0 right-0 w-1.5 h-full cursor-e-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'e')} />

      {/* Handlers de resize invisibles (Esquinas) */}
      <div className="absolute top-0 left-0 w-3 h-3 cursor-nw-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'nw')} />
      <div className="absolute top-0 right-0 w-3 h-3 cursor-ne-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'ne')} />
      <div className="absolute bottom-0 left-0 w-3 h-3 cursor-sw-resize z-50" onMouseDown={(e) => handleResizeStart(e, 'sw')} />
      <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-50 flex items-center justify-center bg-transparent" onMouseDown={(e) => handleResizeStart(e, 'se')}>
        {/* Lineas decorativas para SE (Southeast) */}
        <svg className="w-full h-full text-slate-600 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v6h-6" />
        </svg>
      </div>

      {/* Title Bar */}
      <div
        ref={handleRef}
        className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700 cursor-move select-none"
      >
        <span className="text-sm font-semibold text-slate-300">{win.title}</span>
        <div className="flex gap-2">
          <button
            onClick={() => minimizeWindow(win.id)}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors z-50 relative"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => closeWindow(win.id)}
            className="p-1 text-slate-400 hover:text-white hover:bg-red-500 rounded transition-colors z-50 relative"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4 bg-slate-900 text-slate-200 relative">
        {children}
      </div>
    </div>
  );
};

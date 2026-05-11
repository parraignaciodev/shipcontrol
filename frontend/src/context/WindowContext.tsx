import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface WindowState {
  id: string;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  component: string;
}

interface WindowContextType {
  windows: WindowState[];
  openWindow: (id: string, title: string, component: string, defaultWidth?: number, defaultHeight?: number) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, width: number, height: number, x: number, y: number) => void;
  resetWindow: (id: string) => void;
}

const WindowContext = createContext<WindowContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'shipcontrol_windows_state';

export const WindowProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [windows, setWindows] = useState<WindowState[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((w: any) => ({
          ...w,
          x: isNaN(w.x) || w.x === null ? 100 : w.x,
          y: isNaN(w.y) || w.y === null ? 100 : w.y,
          width: isNaN(w.width) || w.width === null ? 600 : w.width,
          height: isNaN(w.height) || w.height === null ? 400 : w.height,
        }));
      } catch (e) {
        console.error('Failed to parse window state', e);
      }
    }
    return [];
  });

  const [activeZIndex, setActiveZIndex] = useState(10);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(windows));
  }, [windows]);

  const openWindow = (id: string, title: string, component: string, defaultWidth = 800, defaultHeight = 600) => {
    setWindows(prev => {
      const existing = prev.find(w => w.id === id);
      if (existing) {
        return prev.map(w =>
          w.id === id ? { ...w, isOpen: true, isMinimized: false, zIndex: activeZIndex + 1 } : w
        );
      }
      
      const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
      const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
      
      const centerX = Math.max(0, (vw - defaultWidth) / 2) + (prev.length * 20);
      const centerY = Math.max(0, (vh - defaultHeight) / 2) + (prev.length * 20);

      return [
        ...prev,
        {
          id,
          title,
          isOpen: true,
          isMinimized: false,
          x: centerX,
          y: centerY,
          width: defaultWidth,
          height: defaultHeight,
          zIndex: activeZIndex + 1,
          component
        }
      ];
    });
    setActiveZIndex(prev => prev + 1);
  };

  const closeWindow = (id: string) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, isOpen: false } : w)));
  };

  const minimizeWindow = (id: string) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, isMinimized: !w.isMinimized } : w)));
  };

  const focusWindow = (id: string) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, zIndex: activeZIndex + 1 } : w)));
    setActiveZIndex(prev => prev + 1);
  };

  const moveWindow = (id: string, x: number, y: number) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, x, y } : w)));
  };

  const resizeWindow = (id: string, width: number, height: number, x: number, y: number) => {
    setWindows(prev => prev.map(w => (w.id === id ? { ...w, width, height, x, y } : w)));
  };

  const resetWindow = (id: string) => {
    setWindows(prev => prev.map(w => {
      if (w.id === id) {
        const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
        const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
        return {
          ...w,
          width: 800,
          height: 600,
          x: Math.max(0, (vw - 800) / 2),
          y: Math.max(0, (vh - 600) / 2)
        };
      }
      return w;
    }));
  };

  return (
    <WindowContext.Provider value={{ windows, openWindow, closeWindow, minimizeWindow, focusWindow, moveWindow, resizeWindow, resetWindow }}>
      {children}
    </WindowContext.Provider>
  );
};

export const useWindowContext = () => {
  const context = useContext(WindowContext);
  if (!context) {
    throw new Error('useWindowContext must be used within a WindowProvider');
  }
  return context;
};

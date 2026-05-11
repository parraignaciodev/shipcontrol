import { useState, useEffect } from 'react';
import { Terminal, Package, Smartphone, Square, RefreshCw, Users, LogOut, BarChart2 } from 'lucide-react';
import { useWindowContext } from '../context/WindowContext';
import { useAuth } from '../context/AuthContext';

export const Taskbar: React.FC = () => {
  const { windows, openWindow, minimizeWindow, focusWindow, resetWindow } = useWindowContext();
  const { user, logout } = useAuth();
  console.log("Current user state in Taskbar:", user);
  const [contextMenu, setContextMenu] = useState<{ id: string, x: number, y: number } | null>(null);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    if (contextMenu) {
      document.addEventListener('click', closeMenu);
      document.addEventListener('contextmenu', closeMenu);
    }
    return () => {
      document.removeEventListener('click', closeMenu);
      document.removeEventListener('contextmenu', closeMenu);
    };
  }, [contextMenu]);

  const handleAppLaunch = (id: string, title: string, component: string, width?: number, height?: number) => {
    openWindow(id, title, component, width, height);
  };

  return (
    <>
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-slate-900/90 backdrop-blur border-t border-slate-800 flex items-center px-4 gap-2 z-[9999]">
        
        {/* Start Menu / Quick Launch */}
        <div className="flex items-center gap-2 pr-4 border-r border-slate-700">
          <button
            onClick={() => handleAppLaunch('bultos', 'Consulta de Bultos', 'ConsultaBultos', 1000, 600)}
            className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors group"
          >
            <Package size={18} className="text-blue-400 group-hover:text-blue-300" />
            <span className="hidden sm:inline">Bultos</span>
          </button>
          <button
            onClick={() => handleAppLaunch('event-entry', 'Event Entry Terminal', 'EventEntry', 400, 450)}
            className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors group"
          >
            <Terminal size={18} className="text-cyan-400 group-hover:text-cyan-300" />
            <span className="hidden sm:inline">Activity</span>
          </button>
          <button
            onClick={() => handleAppLaunch('rf-menu', 'RF Menu', 'RFMenu', 350, 550)}
            className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors group"
          >
            <Smartphone size={18} className="text-green-400 group-hover:text-green-300" />
            <span className="hidden sm:inline">RF Menu</span>
          </button>
          
          {user?.rol_id === 1 && (
            <>
              <button
                onClick={() => handleAppLaunch('dashboard', 'Dashboard', 'Dashboard', 1100, 750)}
                className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors group border-l border-slate-700 ml-1 pl-3"
              >
                <BarChart2 size={18} className="text-blue-500 group-hover:text-blue-400" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
              <button
                onClick={() => handleAppLaunch('user-management', 'Gestión de Usuarios', 'UserManagement', 800, 600)}
                className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors group"
              >
                <Users size={18} className="text-purple-400 group-hover:text-purple-300" />
                <span className="hidden sm:inline">Usuarios</span>
              </button>
            </>
          )}
        </div>

        {/* Open Windows Indicator */}
        <div className="flex-1 flex items-center gap-2 px-2 overflow-x-auto relative">
          {windows.filter(w => w.isOpen).map(win => (
            <button
              key={win.id}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setContextMenu({ id: win.id, x: e.clientX, y: e.clientY });
              }}
              onClick={() => {
                if (win.isMinimized) {
                  minimizeWindow(win.id);
                  focusWindow(win.id);
                } else {
                  focusWindow(win.id);
                }
              }}
              className={`flex items-center gap-2 px-3 py-1 text-sm rounded-md transition-all min-w-32 max-w-48 truncate border ${!win.isMinimized
                  ? 'bg-slate-800 border-blue-500/50 text-white shadow-inner'
                  : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
            >
              <Square size={14} />
              <span className="truncate">{win.title}</span>
            </button>
          ))}
        </div>

        {/* Right Section: Logo & Logout */}
        <div className="flex items-center gap-4 pr-2">
          <div className="text-slate-500 text-sm font-semibold tracking-wider hidden md:block">
            SHIPCONTROL
          </div>
          
          <div className="flex items-center gap-3 border-l border-slate-700 pl-4">
            <div className="flex flex-col items-end leading-none">
              <span className="text-sm font-bold text-slate-200">
                {user?.username}
              </span>
              <span className="text-[10px] text-slate-500 font-medium tracking-widest">
                {user?.rol_id === 1 ? 'ADMIN' : 'OPERATOR'}
              </span>
            </div>
            <button
              onClick={() => logout()}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md transition-colors"
              title="Cerrar Sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div 
          className="fixed z-[10000] bg-slate-800 border border-slate-600 shadow-2xl rounded-md py-1 min-w-[160px]"
          style={{ left: contextMenu.x, top: contextMenu.y - 45 }}
        >
          <button
            onClick={() => resetWindow(contextMenu.id)}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-700 flex items-center gap-2 transition-colors"
          >
            <RefreshCw size={14} className="text-yellow-400" />
            Resetear posición
          </button>
        </div>
      )}
    </>
  );
};

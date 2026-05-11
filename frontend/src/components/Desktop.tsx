import React, { lazy, Suspense } from 'react';
import { useWindowContext } from '../context/WindowContext';
import { Taskbar } from './Taskbar';
import { Window } from './Window';

const ConsultaBultos = lazy(() => import('../apps/ConsultaBultos'));
const EventEntry = lazy(() => import('../apps/EventEntry'));
const RFMenu = lazy(() => import('../apps/RFMenu'));
const UserManagement = lazy(() => import('../apps/UserManagement'));
const Dashboard = lazy(() => import('../apps/Dashboard'));

const renderApp = (componentName: string) => {
  switch (componentName) {
    case 'ConsultaBultos':
      return <ConsultaBultos />;
    case 'EventEntry':
      return <EventEntry />;
    case 'RFMenu':
      return <RFMenu />;
    case 'UserManagement':
      return <UserManagement />;
    case 'Dashboard':
      return <Dashboard />;
    default:
      return <div>App Not Found</div>;
  }
};

export const Desktop: React.FC = () => {
  const { windows } = useWindowContext();

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 flex flex-col font-sans pb-12">
      {/* Background Graphic */}
      <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
        <div className="text-[12rem] font-bold tracking-tighter">SHIPCONTROL</div>
      </div>

      {/* Desktop Area */}
      <div className="flex-1 relative z-10 w-full h-full">
        {windows.map(win => (
          <Window key={win.id} window={win}>
            <Suspense fallback={<div className="flex justify-center items-center h-full text-slate-400">Cargando aplicación...</div>}>
              {renderApp(win.component)}
            </Suspense>
          </Window>
        ))}
      </div>

      {/* Taskbar */}
      <Taskbar />
    </div>
  );
};

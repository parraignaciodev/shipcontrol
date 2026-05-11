import { useState, useEffect } from 'react';
import { Square, Coffee, Wrench, Clock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function EventEntry() {
  const [activeEvent, setActiveEvent] = useState<{ id: number; type: string; start: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    if (user?.username) {
      checkCurrentActivity(user.username);
    }
  }, [user]);

  const checkCurrentActivity = async (username: string) => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/activity/current/${username}`);
      if (response.ok) {
        const data = await response.json();
        setActiveEvent({ id: data.id, type: data.activity_type, start: data.start_time });
      }
    } catch (e) {
      console.error('No hay actividad pendiente o error al consultar', e);
    } finally {
      setLoading(false);
    }
  };

  const startEvent = async (type: string) => {
    if (!user?.username) {
      setError("Usuario no encontrado en la sesión.");
      return;
    }
    setError('');
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/activity/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username,
          activity_type: type,
          start_time: new Date().toISOString()
        })
      });
      if (response.ok) {
        const data = await response.json();
        setActiveEvent({ id: data.id, type: data.activity_type, start: data.start_time });
      } else {
        const errData = await response.json();
        setError(errData.detail || "Error al iniciar la actividad");
      }
    } catch (e) {
      console.error(e);
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const stopEvent = async () => {
    if (!activeEvent) return;
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/activity/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          end_time: new Date().toISOString()
        })
      });
      if (response.ok) {
        setActiveEvent(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-4">
      <div className="bg-slate-800/80 p-6 rounded-xl border border-slate-700 w-full max-w-sm shadow-xl">
        <h2 className="text-xl font-bold text-center mb-6 text-slate-100 flex items-center justify-center gap-2">
          <Clock className="text-cyan-400" /> Event Entry Terminal
        </h2>

        {activeEvent ? (
          <div className="flex flex-col items-center gap-6">
            <div className="text-center">
              <p className="text-sm text-slate-400 mb-1">Actividad Actual</p>
              <p className="text-2xl font-bold text-cyan-400">{activeEvent.type}</p>
              <p className="text-xs text-slate-500 mt-2">
                Inició: {new Date(activeEvent.start).toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={stopEvent}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/50 rounded-lg transition-all font-bold tracking-wider"
            >
              <Square fill="currentColor" size={20} /> DETENER ACTIVIDAD
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="mb-2 p-3 bg-slate-900 rounded-lg border border-slate-700 flex items-center gap-3">
              <div className="bg-cyan-500/20 p-2 rounded-full">
                <User size={18} className="text-cyan-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Operario Logueado</p>
                <p className="text-lg font-bold text-slate-200">{user?.username}</p>
              </div>
            </div>
            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
            
            <button
              onClick={() => startEvent('B2C-SUPPORT')}
              disabled={loading}
              className="flex items-center justify-center gap-3 p-4 bg-slate-700 hover:bg-blue-600 border border-slate-600 rounded-lg transition-all group"
            >
              <Wrench className="text-blue-400 group-hover:text-white" />
              <span className="font-semibold tracking-wide">B2C SUPPORT</span>
            </button>
            <button
              onClick={() => startEvent('BREAK')}
              disabled={loading}
              className="flex items-center justify-center gap-3 p-4 bg-slate-700 hover:bg-yellow-600 border border-slate-600 rounded-lg transition-all group"
            >
              <Coffee className="text-yellow-400 group-hover:text-white" />
              <span className="font-semibold tracking-wide">BREAK</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

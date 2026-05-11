import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, RefreshCw, BarChart2, Package, Layers, Users, AlertTriangle } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line, AreaChart, Area
} from 'recharts';

interface ChartDataPoint {
  name: string;
  value: number;
}

interface TimelineDataPoint {
  time: string;
  count: number;
}

interface StatsSummary {
  total_bultos_hoy: int;
  pallets_cerrados: int;
  usuarios_activos: int;
  intentos_fallidos: int;
  bultos_por_carrier: ChartDataPoint[];
  estados_bultos: ChartDataPoint[];
  actividad_reciente: TimelineDataPoint[];
}


const CARRIER_COLORS: Record<string, string> = {
  'MELI': '#fbbf24',
  'FAL': '#10b981',
  'CHX': '#ef4444',
  'BLEX': '#a855f7'
};
const DEFAULT_CARRIER_COLOR = '#64748b';


const STATUS_COLORS: Record<string, string> = {
  'Packed': '#3b82f6',
  'Shipped': '#10b981',
  'Open': '#f59e0b',
};
const DEFAULT_STATUS_COLOR = '#64748b';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const esAdmin = user?.rol_id === 1;

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:8000/stats/summary');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        setError('Error al cargar métricas');
      }
    } catch (e) {
      setError('Error de conexión al servidor analítico');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (esAdmin) {
      fetchStats();
    }
  }, [esAdmin]);

  if (!esAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <ShieldAlert size={64} className="text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-100">Acceso Denegado</h2>
        <p className="text-slate-400 mt-2">Esta ventana es exclusiva para la gerencia operativa.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden bg-slate-950 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-blue-500/20 p-2 rounded-lg border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <BarChart2 className="text-blue-400" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Dashboard de Gestión</h2>
            <p className="text-xs text-slate-400 font-medium">Analítica en tiempo real - Últimas 24 horas</p>
          </div>
        </div>

        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm font-semibold text-slate-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refrescar
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Contenido Principal con Scroll */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">

        {/* KPIs Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Package size={100} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-500/20 rounded-md text-blue-400"><Package size={18} /></div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Bultos Hoy</h3>
            </div>
            <p className="text-4xl font-black text-slate-100">{loading ? '...' : stats?.total_bultos_hoy ?? 0}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Layers size={100} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-emerald-500/20 rounded-md text-emerald-400"><Layers size={18} /></div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pallets Cerrados</h3>
            </div>
            <p className="text-4xl font-black text-slate-100">{loading ? '...' : stats?.pallets_cerrados ?? 0}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Users size={100} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-500/20 rounded-md text-purple-400"><Users size={18} /></div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Usuarios Activos</h3>
            </div>
            <p className="text-4xl font-black text-slate-100">{loading ? '...' : stats?.usuarios_activos ?? 0}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <AlertTriangle size={100} />
            </div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-red-500/20 rounded-md text-red-400"><AlertTriangle size={18} /></div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-red-400/80">Fallos Acceso (24h)</h3>
            </div>
            <p className="text-4xl font-black text-red-400">{loading ? '...' : stats?.intentos_fallidos ?? 0}</p>
          </div>
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

          {/* BarChart Carriers */}
          <div className="col-span-1 lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg h-80 flex flex-col">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Bultos por Carrier</h3>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.bultos_por_carrier || []} margin={{ top: 5, right: 30, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <RechartsTooltip
                    cursor={{ fill: '#1e293b' }}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', color: '#f1f5f9' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {
                      (stats?.bultos_por_carrier || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CARRIER_COLORS[entry.name] || DEFAULT_CARRIER_COLOR} />
                      ))
                    }
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* PieChart Estados */}
          <div className="col-span-1 bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg h-80 flex flex-col">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Estado General</h3>
            <div className="flex-1 w-full min-h-0 relative">
              {(stats?.estados_bultos?.length === 0) ? (
                <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">Sin datos</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats?.estados_bultos || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {(stats?.estados_bultos || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || DEFAULT_STATUS_COLOR} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', color: '#f1f5f9' }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

        </div>

        {/* Timeline Chart */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg h-72 flex flex-col mb-4">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Actividad Registrada (24h)</h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.actividad_reciente || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="time" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', color: '#f1f5f9' }}
                  itemStyle={{ color: '#8b5cf6', fontWeight: 'bold' }}
                  labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                />
                <Area type="monotone" dataKey="count" name="Interacciones" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}

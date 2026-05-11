import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Search, Table } from 'lucide-react';

interface Bulto {
  id: number;
  created_at: string | null;
  location: string | null;
  carrier_name: string | null;
  status_name: string | null;
  lpn: string;
  distribution_order: string | null;
  tracking_number: string;
  unidades: number;
  pallet_code: string | null;
  items: any;
  wave_number: string | null;
  shipment_date: string | null;
}

export default function ConsultaBultos() {
  const [bultos, setBultos] = useState<Bulto[]>([]);
  const [loading, setLoading] = useState(false);
  const [skip, setSkip] = useState(0);
  const limit = 50;


  const [shipVia, setShipVia] = useState('');
  const [status, setStatus] = useState('Ambos');
  const [lpns, setLpns] = useState('');
  const [tracking, setTracking] = useState('');
  const [pallet, setPallet] = useState('');
  const [wave, setWave] = useState('');

  const fetchBultos = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('skip', skip.toString());
      params.append('limit', limit.toString());

      if (shipVia) params.append('ship_via', shipVia);
      if (status && status !== 'Ambos') params.append('status', status);
      if (lpns.trim()) params.append('lpns', lpns);
      if (tracking.trim()) params.append('tracking', tracking);
      if (pallet.trim()) params.append('pallet', pallet);
      if (wave.trim()) params.append('wave', wave);

      const response = await fetch(`http://localhost:8000/bultos/?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setBultos(data);
      }
    } catch (error) {
      console.error('Error fetching bultos:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBultos();
  }, [skip]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (skip === 0) {
      fetchBultos();
    } else {
      setSkip(0);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams();

      if (shipVia) params.append('ship_via', shipVia);
      if (status && status !== 'Ambos') params.append('status', status);
      if (lpns.trim()) params.append('lpns', lpns);
      if (tracking.trim()) params.append('tracking', tracking);
      if (pallet.trim()) params.append('pallet', pallet);
      if (wave.trim()) params.append('wave', wave);

      const response = await fetch(`http://localhost:8000/bultos/export?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Error al generar el Excel');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;

      const today = new Date().toISOString().split('T')[0];
      a.download = `Reporte_Bultos_${today}.xlsx`;

      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exportando a Excel:', error);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const formatItems = (items: any) => {
    if (!items) return '-';
    if (Array.isArray(items)) return items.length > 0 ? items.join(', ') : '-';
    if (typeof items === 'object') return Object.keys(items).length > 0 ? JSON.stringify(items) : '-';
    return String(items);
  };

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Search Panel */}
      <div className="bg-slate-800 p-4 rounded-md border border-slate-700 shadow-md flex-shrink-0">
        <h2 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
          <Search className="text-cyan-400" size={20} /> Consulta de Bultos
        </h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">Ship VIA</label>
            <select
              value={shipVia}
              onChange={e => setShipVia(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="">Todos</option>
              <option value="BLEX">BLEX</option>
              <option value="MELI">MELI</option>
              <option value="FAL">FAL</option>
              <option value="CHX">CHX</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">Status</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="Ambos">Ambos</option>
              <option value="Packed">Packed</option>
              <option value="Shipped">Shipped</option>
            </select>
          </div>

          <div className="flex flex-col gap-1 lg:col-span-2">
            <label className="text-xs font-semibold text-slate-400">LPNs (separados por coma)</label>
            <input
              type="text"
              value={lpns}
              onChange={e => setLpns(e.target.value)}
              placeholder="Ej: LPN123, LPN124"
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">Tracking Number</label>
            <input
              type="text"
              value={tracking}
              onChange={e => setTracking(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">Pallet Code</label>
            <input
              type="text"
              value={pallet}
              onChange={e => setPallet(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-400">Wave Number</label>
            <input
              type="text"
              value={wave}
              onChange={e => setWave(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading || bultos.length === 0}
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded p-2 transition-colors disabled:opacity-50 flex-shrink-0"
              title="Descargar Excel"
            >
              <Table size={18} />
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded p-2 transition-colors disabled:opacity-50"
            >
              <Search size={18} /> Consultar
            </button>
          </div>
        </form>
      </div>

      {/* Tabla Resultados */}
      <div className="flex-1 overflow-auto bg-slate-800 rounded-md border border-slate-700 shadow-md relative min-h-0">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="bg-slate-900 sticky top-0 z-10 shadow-sm text-slate-400">
            <tr>
              <th className="px-3 py-2 font-semibold">Create Time</th>
              <th className="px-3 py-2 font-semibold">Location</th>
              <th className="px-3 py-2 font-semibold">Ship VIA</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">LPN</th>
              <th className="px-3 py-2 font-semibold">Dist. Order</th>
              <th className="px-3 py-2 font-semibold">Tracking</th>
              <th className="px-3 py-2 font-semibold text-center">Qty</th>
              <th className="px-3 py-2 font-semibold">Pallet</th>
              <th className="px-3 py-2 font-semibold">Items</th>
              <th className="px-3 py-2 font-semibold">Wave</th>
              <th className="px-3 py-2 font-semibold">Shipment Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {loading ? (
              <tr>
                <td colSpan={12} className="px-4 py-8 text-center text-sm text-slate-400">
                  <div className="flex justify-center items-center gap-2">
                    <RefreshCw className="animate-spin text-cyan-400" size={18} /> Buscando datos...
                  </div>
                </td>
              </tr>
            ) : bultos.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-4 py-12 text-center text-sm text-slate-400 font-medium bg-slate-800/50">
                  No se encontraron datos para los filtros seleccionados
                </td>
              </tr>
            ) : (
              bultos.map(bulto => (
                <tr key={bulto.id} className="hover:bg-slate-700/50 transition-colors">
                  <td className="px-3 py-2 text-slate-300">{formatDate(bulto.created_at)}</td>
                  <td className="px-3 py-2 text-emerald-400 font-medium">{bulto.location || '-'}</td>
                  <td className="px-3 py-2 text-cyan-400 font-medium">{bulto.carrier_name || '-'}</td>
                  <td className="px-3 py-2 text-slate-300">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-bold ${bulto.status_name === 'Shipped' ? 'bg-green-900/50 text-green-400 border border-green-700' :
                      bulto.status_name === 'Packed' ? 'bg-amber-900/50 text-amber-400 border border-amber-700' :
                        'bg-slate-700 text-slate-300 border border-slate-600'
                      }`}>
                      {bulto.status_name || '-'}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-blue-400">{bulto.lpn}</td>
                  <td className="px-3 py-2 text-slate-300">{bulto.distribution_order || '-'}</td>
                  <td className="px-3 py-2 font-mono text-slate-300">{bulto.tracking_number}</td>
                  <td className="px-3 py-2 text-slate-300 font-medium text-center">{bulto.unidades}</td>
                  <td className="px-3 py-2 text-slate-300">{bulto.pallet_code || '-'}</td>
                  <td className="px-3 py-2 text-slate-400 max-w-[150px] truncate" title={formatItems(bulto.items)}>
                    {formatItems(bulto.items)}
                  </td>
                  <td className="px-3 py-2 text-slate-300">{bulto.wave_number || '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{formatDate(bulto.shipment_date)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Paginas */}
      <div className="flex flex-shrink-0 items-center justify-between text-sm text-slate-400 bg-slate-800 p-3 rounded-md border border-slate-700 shadow-sm">
        <div>
          Mostrando {bultos.length} registros (Página {Math.floor(skip / limit) + 1})
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSkip(s => Math.max(0, s - limit))}
            disabled={skip === 0 || loading}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
          >
            <ChevronLeft size={16} /> Anterior
          </button>
          <button
            onClick={() => setSkip(s => s + limit)}
            disabled={bultos.length < limit || loading}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
          >
            Siguiente <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

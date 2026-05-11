import { useState, useEffect } from 'react';
import { PackageOpen, Box, Truck, ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';

export default function RFMenu() {
  const [activeScreen, setActiveScreen] = useState<'MENU' | 'CREATE' | 'PALLETIZE' | 'SHIP'>('MENU');


  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });

    if (type === 'success') {
      setTimeout(() => setMessage(null), 4000);
    }
  };


  const [palletCode, setPalletCode] = useState('');
  const [lpn, setLpn] = useState('');
  const [loading, setLoading] = useState(false);

  const [username, setUsername] = useState('PEREZIGN');
  useEffect(() => {
    const stored = localStorage.getItem('shipcontrol_username');
    if (stored) setUsername(stored);
  }, []);

  const handleCreatePallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch('http://localhost:8000/pallets/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pallet_code: palletCode, username: username })
      });
      const data = await response.json();
      if (response.ok) {
        showMessage('Pallet creado en base de datos. Listo para palletizar.', 'success');
        setActiveScreen('PALLETIZE');
      } else {
        showMessage(data.detail || 'Error al crear pallet', 'error');
      }
    } catch (err) {
      showMessage('Error de conexión con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePalletize = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch('http://localhost:8000/smart-palletize/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lpn: lpn, pallet_code: palletCode })
      });
      const data = await response.json();
      if (response.ok) {
        showMessage(data.message || `Bulto ${lpn} agregado a pallet ${palletCode}`, 'success');
        setLpn('');
      } else {
        showMessage(data.detail || 'Error al palletizar', 'error');
      }
    } catch (err) {
      showMessage('Error de conexión con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleShip = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch('http://localhost:8000/pallets/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pallet_code: palletCode, username: username })
      });
      const data = await response.json();
      if (response.ok) {
        showMessage(data.message || 'Pallet despachado', 'success');
        setPalletCode('');
      } else {
        showMessage(data.detail || 'Error al despachar', 'error');
      }
    } catch (err) {
      showMessage('Error de conexión con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    { id: 'CREATE', label: '1. CREAR PALLET', icon: Box, color: 'text-emerald-400' },
    { id: 'PALLETIZE', label: '2. PALLETIZAR', icon: PackageOpen, color: 'text-blue-400' },
    { id: 'SHIP', label: '3. DESPACHO MASIVO', icon: Truck, color: 'text-yellow-400' },
  ];

  const renderFeedback = () => {
    if (!message) return null;
    return (
      <div className={`p-4 rounded-md mb-4 flex items-start gap-3 text-sm font-bold shadow-lg ${message.type === 'success' ? 'bg-green-900/80 text-green-400 border border-green-500' : 'bg-red-900/80 text-red-400 border border-red-500'}`}>
        <div className="mt-0.5">
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
        </div>
        <div className="flex-1 whitespace-pre-wrap">{message.text}</div>
      </div>
    );
  };



  return (
    <div className="h-full flex flex-col p-2 bg-slate-900">
      {renderFeedback()}

      {activeScreen === 'MENU' && (
        <>
          <div className="bg-slate-800 p-3 mb-6 rounded border border-slate-700 text-center font-mono text-sm tracking-widest text-slate-300">
            MENU OPERATIVO WMS
          </div>
          <div className="flex flex-col gap-4">
            {menuItems.map((item: any) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveScreen(item.id);
                  setMessage(null);
                }}
                className="flex items-center gap-4 px-4 py-6 bg-slate-800 hover:bg-slate-700 rounded-lg border-2 border-slate-700 shadow-md active:scale-[0.98] transition-all text-left"
              >
                <div className={`p-3 bg-slate-900 rounded-md ${item.color}`}>
                  <item.icon size={28} />
                </div>
                <span className="text-xl font-bold text-slate-200 uppercase tracking-wider">{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {activeScreen === 'CREATE' && (
        <div className="flex-1 flex flex-col">
          <button type="button" onClick={() => { setActiveScreen('MENU'); setMessage(null); }} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 font-bold w-fit">
            <ArrowLeft size={20} /> ATRÁS
          </button>
          <h2 className="text-2xl font-bold text-emerald-400 mb-6 uppercase tracking-wider border-b border-emerald-900 pb-2">Crear Pallet</h2>
          <form onSubmit={handleCreatePallet} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-400">CÓDIGO DE PALLET</label>
              <input
                type="text"
                value={palletCode}
                onChange={e => setPalletCode(e.target.value.toUpperCase())}
                placeholder="Ej: PLCHX0001"
                required
                autoFocus
                className="bg-slate-800 border-2 border-slate-700 p-4 text-2xl rounded text-white focus:outline-none focus:border-emerald-500 font-mono tracking-wider"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-4 bg-emerald-600 hover:bg-emerald-500 text-white p-5 rounded-lg font-bold text-xl uppercase tracking-wider shadow-lg disabled:opacity-50"
            >
              {loading ? 'Guardando...' : 'Registrar'}
            </button>
          </form>
        </div>
      )}

      {activeScreen === 'PALLETIZE' && (
        <div className="flex-1 flex flex-col">
          <button type="button" onClick={() => { setActiveScreen('MENU'); setMessage(null); }} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 font-bold w-fit">
            <ArrowLeft size={20} /> ATRÁS
          </button>
          <h2 className="text-2xl font-bold text-blue-400 mb-6 uppercase tracking-wider border-b border-blue-900 pb-2">Palletizar</h2>
          <form onSubmit={handlePalletize} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-400">PALLET</label>
              <input
                type="text"
                value={palletCode}
                onChange={e => setPalletCode(e.target.value.toUpperCase())}
                placeholder="Escanea Pallet"
                required
                className="bg-slate-800 border-2 border-slate-700 p-4 text-xl rounded text-white focus:outline-none focus:border-blue-500 font-mono tracking-wider"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-400">LPN</label>
              <input
                type="text"
                value={lpn}
                onChange={e => setLpn(e.target.value.toUpperCase())}
                placeholder="Escanea Bulto"
                required
                autoFocus
                className="bg-slate-800 border-2 border-slate-700 p-4 text-2xl rounded text-white focus:outline-none focus:border-blue-500 font-mono tracking-wider"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-4 bg-blue-600 hover:bg-blue-500 text-white p-5 rounded-lg font-bold text-xl uppercase tracking-wider shadow-lg disabled:opacity-50"
            >
              {loading ? 'Procesando...' : 'Asignar a Pallet'}
            </button>
          </form>
        </div>
      )}

      {activeScreen === 'SHIP' && (
        <div className="flex-1 flex flex-col">
          <button type="button" onClick={() => { setActiveScreen('MENU'); setMessage(null); }} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 font-bold w-fit">
            <ArrowLeft size={20} /> ATRÁS
          </button>
          <h2 className="text-2xl font-bold text-yellow-400 mb-6 uppercase tracking-wider border-b border-yellow-900 pb-2">Despacho Masivo</h2>
          <form onSubmit={handleShip} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-400">PALLET A DESPACHAR</label>
              <input
                type="text"
                value={palletCode}
                onChange={e => setPalletCode(e.target.value.toUpperCase())}
                placeholder="Escanea Pallet"
                required
                autoFocus
                className="bg-slate-800 border-2 border-slate-700 p-4 text-2xl rounded text-white focus:outline-none focus:border-yellow-500 font-mono tracking-wider"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-4 bg-yellow-600 hover:bg-yellow-500 text-white p-5 rounded-lg font-bold text-xl uppercase tracking-wider shadow-lg disabled:opacity-50"
            >
              {loading ? 'Despachando...' : 'Confirmar Despacho'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

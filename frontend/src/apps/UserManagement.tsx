import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Users, ShieldAlert, CheckCircle2, XCircle, UserPlus, Shield } from 'lucide-react';

interface Usuario {
  id: number;
  nombre_completo: string;
  username: string;
  email: string;
  rol_id: number;
  rol_name: string;
  activo: boolean;
}

export default function UserManagement() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');


  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [nuevoRolId, setNuevoRolId] = useState(2);
  const [successMessage, setSuccessMessage] = useState('');

  const esAdmin = user?.rol_id === 1;

  useEffect(() => {
    if (esAdmin) {
      fetchUsuarios();
    }
  }, [esAdmin]);

  const fetchUsuarios = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/usuarios/');
      if (res.ok) {
        const data = await res.json();
        setUsuarios(data);
      }
    } catch (e) {
      setError('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;

    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const res = await fetch('http://localhost:8000/usuarios/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_completo: nuevoNombre.trim(),
          email: nuevoEmail.trim() || undefined,
          rol_id: nuevoRolId
        })
      });

      if (res.ok) {
        const data = await res.json();
        setUsuarios([...usuarios, data]);
        setNuevoNombre('');
        setNuevoEmail('');
        setSuccessMessage(`Usuario creado (${data.username}). Clave temporal: Bienvenido2026`);
      } else {
        const errData = await res.json();
        setError(errData.detail || 'Error al crear usuario');
      }
    } catch (e) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:8000/usuarios/${id}/toggle-status`, {
        method: 'PUT'
      });
      if (res.ok) {
        const data = await res.json();
        setUsuarios(usuarios.map(u => u.id === id ? { ...u, activo: data.activo } : u));
      } else {
        const errData = await res.json();
        alert(errData.detail || 'Error al cambiar estado');
      }
    } catch (e) {
      alert('Error de conexión');
    }
  };

  if (!esAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <ShieldAlert size={64} className="text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-100">Acceso Denegado</h2>
        <p className="text-slate-400 mt-2">Esta ventana es exclusiva para administradores del sistema.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-purple-500/20 p-2 rounded-lg">
          <Users className="text-purple-400" size={24} />
        </div>
        <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Gestión de Usuarios</h2>
      </div>

      {/* Creación de Usuario */}
      <div className="bg-slate-800/80 border border-slate-700 p-5 rounded-xl mb-6 shadow-lg">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <UserPlus size={16} /> Crear Nuevo Operador
        </h3>
        <form onSubmit={handleCreateUser} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-400 mb-1">Nombre Completo</label>
            <input
              type="text"
              value={nuevoNombre}
              onChange={e => setNuevoNombre(e.target.value)}
              placeholder="EJ: JUAN PEREZ"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors uppercase"
              disabled={loading}
              required
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-400 mb-1">Email (Opcional)</label>
            <input
              type="email"
              value={nuevoEmail}
              onChange={e => setNuevoEmail(e.target.value)}
              placeholder="vacio = autogenerado"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
              disabled={loading}
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-medium text-slate-400 mb-1">Rol del Sistema</label>
            <select
              value={nuevoRolId}
              onChange={e => setNuevoRolId(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-purple-500 transition-colors"
              disabled={loading}
            >
              <option value={2}>OPERADOR</option>
              <option value={1}>ADMINISTRADOR</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading || !nuevoNombre}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold py-2 px-6 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            Crear Usuario
          </button>
        </form>
        {error && <p className="text-red-400 text-sm mt-3 flex items-center gap-1"><XCircle size={14} /> {error}</p>}
        {successMessage && <p className="text-green-400 text-sm mt-3 flex items-center gap-1 font-medium"><CheckCircle2 size={14} /> {successMessage}</p>}
      </div>

      {/* Lista de Usuarios */}
      <div className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-900/80 sticky top-0 z-10 backdrop-blur-sm">
              <tr>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">ID</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">Username</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">Nombre Completo</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">Email</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">Rol</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700">Estado</th>
                <th className="p-4 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-700 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {usuarios.map(u => (
                <tr key={u.id} className="hover:bg-slate-800/80 transition-colors group">
                  <td className="p-4 text-sm font-mono text-slate-500">#{u.id}</td>
                  <td className="p-4 text-sm font-bold text-cyan-400 tracking-wide">{u.username}</td>
                  <td className="p-4 text-sm text-slate-200">{u.nombre_completo}</td>
                  <td className="p-4 text-sm text-slate-400">{u.email}</td>
                  <td className="p-4 text-sm">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${u.rol_id === 1 ? 'bg-purple-500/20 text-purple-400' : 'bg-slate-700 text-slate-300'
                      }`}>
                      {u.rol_id === 1 && <Shield size={12} />}
                      {u.rol_name}
                    </span>
                  </td>
                  <td className="p-4 text-sm">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${u.activo ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                      {u.activo ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {u.activo ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => toggleStatus(u.id)}
                      disabled={u.username === "PEREZIGN"}
                      className={`text-xs font-semibold px-3 py-1.5 rounded transition-colors ${u.username === "PEREZIGN" ? 'opacity-30 cursor-not-allowed bg-slate-700 text-slate-400' :
                          u.activo ? 'bg-slate-700 hover:bg-red-500/20 hover:text-red-400 text-slate-300' : 'bg-slate-700 hover:bg-green-500/20 hover:text-green-400 text-slate-300'
                        }`}
                    >
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {usuarios.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center p-12 text-slate-500">
              <Users size={48} className="mb-4 opacity-50" />
              <p>No hay usuarios registrados.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

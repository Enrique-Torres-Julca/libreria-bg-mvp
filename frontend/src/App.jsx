import { useEffect, useState, useCallback } from 'react';
import {
  Store, ShoppingBag, ClipboardList, Shield, UserCheck, Package, Wallet
} from 'lucide-react';
import { api } from './services/api';
import NuevaVentaView from './components/NuevaVentaView';
import TableroVentasView from './components/TableroVentasView';
import AuditoriaFiadosView from './components/AuditoriaFiadosView';
import StockView from './components/StockView';
import EconomiaView from './components/EconomiaView';

export default function App() {
  const [pestana, setPestana] = useState('POS'); // POS | TABLERO | STOCK | AUDITORIA | ECONOMIA
  const [usuarios, setUsuarios] = useState([]);
  const [usuarioActivo, setUsuarioActivo] = useState(null);
  const [productos, setProductos] = useState([]);
  const [clientesFiado, setClientesFiado] = useState([]);
  const [auditoria, setAuditoria] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [resumenEconomia, setResumenEconomia] = useState(null);
  const [ventaParaVersionar, setVentaParaVersionar] = useState(null);
  const [toast, setToast] = useState(null);

  const notificar = useCallback((mensaje, tipo = 'exito') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 4200);
  }, []);

  const cargarTodo = useCallback(async () => {
    try {
      const [ctx, listaVentas, econ] = await Promise.all([
        api.obtenerContextoInicial(),
        api.listarVentas(),
        api.obtenerResumenEconomia().catch(() => null),
      ]);
      setUsuarios(ctx.usuarios || []);
      setProductos(ctx.productos || []);
      setClientesFiado(ctx.clientesFiado || []);
      setAuditoria(ctx.auditoriaReciente || []);
      setVentas(listaVentas || []);
      setResumenEconomia(econ);

      setUsuarioActivo((prev) => prev || (ctx.usuarios && ctx.usuarios[0]) || null);
    } catch (err) {
      notificar('Error conectando con el servidor: ' + err.message, 'error');
    }
  }, [notificar]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const incompletosCount = ventas.filter((v) => v.venta.estadoGeneral === 'INCOMPLETO').length;
  const stockBajoCount = productos.filter((p) => Number(p.stockReferencial) <= 10).length;

  return (
    <div className="min-h-screen pb-12">
      {/* Cabecera Softly */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#ECE8E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#3A6349] text-white flex items-center justify-center shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#2D2A26]">Librería B&G</h1>
              <p className="text-xs text-[#787166]">
                Gestión Integral · <strong>PROC-02</strong> Pedidos, Stock y Economía
              </p>
            </div>
          </div>

          {/* Navegación por píldoras suaves */}
          <nav className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl sm:rounded-full bg-[#EFECE6] border border-[#E4DFD5]">
            <button
              onClick={() => setPestana('POS')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pestana === 'POS'
                  ? 'bg-white text-[#2D2A26] shadow-xs'
                  : 'text-[#6E675C] hover:text-[#2D2A26]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {ventaParaVersionar ? `Versionando ${ventaParaVersionar.venta.codigoVenta}` : 'Nuevo Pedido'}
            </button>

            <button
              onClick={() => setPestana('TABLERO')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pestana === 'TABLERO'
                  ? 'bg-white text-[#2D2A26] shadow-xs'
                  : 'text-[#6E675C] hover:text-[#2D2A26]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Pedidos
              {incompletosCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#E89B3C] text-white text-[10px]">
                  {incompletosCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setPestana('STOCK')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pestana === 'STOCK'
                  ? 'bg-white text-[#2D2A26] shadow-xs'
                  : 'text-[#6E675C] hover:text-[#2D2A26]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              Stock
              {stockBajoCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#C45B5B] text-white text-[10px]">
                  {stockBajoCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setPestana('AUDITORIA')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pestana === 'AUDITORIA'
                  ? 'bg-white text-[#2D2A26] shadow-xs'
                  : 'text-[#6E675C] hover:text-[#2D2A26]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Fiados y Auditoría
            </button>

            <button
              onClick={() => setPestana('ECONOMIA')}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pestana === 'ECONOMIA'
                  ? 'bg-white text-[#2D2A26] shadow-xs'
                  : 'text-[#6E675C] hover:text-[#2D2A26]'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              Economía
            </button>
          </nav>

          {/* Selector de Turno Activo */}
          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-2xl border border-[#ECE8E0]">
            <UserCheck className="w-4 h-4 text-[#3A6349]" />
            <span className="text-xs text-[#787166]">Turno:</span>
            <select
              value={usuarioActivo?.usuarioId || ''}
              onChange={(e) => {
                const u = usuarios.find((usr) => String(usr.usuarioId) === e.target.value);
                setUsuarioActivo(u || null);
              }}
              className="text-xs font-bold text-[#2D2A26] bg-transparent focus:outline-none"
            >
              {usuarios.map((u) => (
                <option key={u.usuarioId} value={u.usuarioId}>
                  {u.nombreCompleto} ({u.rol})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Notificación flotante Softly */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`px-5 py-3.5 rounded-2xl shadow-lg border text-xs font-semibold ${
              toast.tipo === 'error'
                ? 'bg-[#FBECEC] border-[#EAB8B8] text-[#8E3535]'
                : 'bg-[#2D2A26] border-[#44403A] text-white'
            }`}
          >
            {toast.mensaje}
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {pestana === 'POS' && (
          <NuevaVentaView
            productos={productos}
            clientesFiado={clientesFiado}
            usuarioActivo={usuarioActivo}
            ventaParaVersionar={ventaParaVersionar}
            onCancelarVersion={() => setVentaParaVersionar(null)}
            onVentaGuardada={() => {
              cargarTodo();
              setPestana('TABLERO');
            }}
            notificar={notificar}
          />
        )}

        {pestana === 'TABLERO' && (
          <TableroVentasView
            ventas={ventas}
            usuarioActivo={usuarioActivo}
            onSeleccionarParaVersionar={(detalle) => {
              setVentaParaVersionar(detalle);
              setPestana('POS');
            }}
            onRecargar={cargarTodo}
            notificar={notificar}
          />
        )}

        {pestana === 'STOCK' && (
          <StockView
            productos={productos}
            usuarioActivo={usuarioActivo}
            onRecargar={cargarTodo}
            notificar={notificar}
          />
        )}

        {pestana === 'AUDITORIA' && (
          <AuditoriaFiadosView
            clientesFiado={clientesFiado}
            auditoria={auditoria}
            usuarioActivo={usuarioActivo}
            onRecargar={cargarTodo}
            notificar={notificar}
          />
        )}

        {pestana === 'ECONOMIA' && <EconomiaView resumen={resumenEconomia} />}
      </main>
    </div>
  );
}
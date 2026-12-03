import { useState } from 'react';
import {
  CheckCircle2, Clock, AlertCircle, PackageCheck, XCircle,
  Edit3, KeyRound, Smartphone, Ban
} from 'lucide-react';
import { api } from '../services/api';

const BADGE_ESTADO = {
  EN_PROCESO: { label: 'En Proceso', bg: 'bg-[#EEF3F8] text-[#3B5B78] border-[#D5E1EC]' },
  INCOMPLETO: { label: 'Incompleto / Bloqueado', bg: 'bg-[#FFF4E5] text-[#9A5B13] border-[#F3D9B1]' },
  ENTREGABLE: { label: 'Listo para Entregar', bg: 'bg-[#EAF5EE] text-[#2D6240] border-[#CBE3D3]' },
  ENTREGADA: { label: 'Entregada', bg: 'bg-[#F1EFEA] text-[#5C554B] border-[#E0DCD3]' },
  NO_CONCRETADA: { label: 'No Concretada', bg: 'bg-[#FBECEC] text-[#963A3A] border-[#F2CCCC]' },
};

export default function TableroVentasView({
  ventas,
  usuarioActivo,
  onSeleccionarParaVersionar,
  onRecargar,
  notificar,
}) {
  const [filtro, setFiltro] = useState('TODOS');
  const [modalActivo, setModalActivo] = useState(null); // { tipo: 'PAGO' | 'FIADO' | 'CANCELAR', venta }
  const [billetera, setBilletera] = useState('YAPE');
  const [codigoOperacion, setCodigoOperacion] = useState('');
  const [horaAbono, setHoraAbono] = useState('');
  const [pinAutorizacion, setPinAutorizacion] = useState('');
  const [motivoSinVenta, setMotivoSinVenta] = useState('CLIENTE_DESISTIO');

  const ventasFiltradas = ventas.filter((item) => {
    if (filtro === 'TODOS') return true;
    return item.venta.estadoGeneral === filtro;
  });

  const ejecutarAccionDirecta = async (ventaId, payload, mensajeExito) => {
    try {
      await api.actualizarEstado(ventaId, {
        usuarioId: usuarioActivo.usuarioId,
        ...payload,
      });
      notificar(mensajeExito, 'exito');
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    }
  };

  const handleConfirmarModal = async (e) => {
    e.preventDefault();
    if (!modalActivo) return;
    const ventaId = modalActivo.venta.venta.ventaId;

    try {
      if (modalActivo.tipo === 'PAGO') {
        await api.verificarPago(ventaId, {
          usuarioId: usuarioActivo.usuarioId,
          billetera,
          codigoOperacion,
          horaAbono,
        });
        notificar('Abono digital verificado correctamente.', 'exito');
      } else if (modalActivo.tipo === 'FIADO') {
        await api.autorizarFiado(ventaId, {
          usuarioId: usuarioActivo.usuarioId,
          pinAutorizacion,
        });
        notificar('Excepción de fiado autorizada por la Dueña.', 'exito');
      } else if (modalActivo.tipo === 'CANCELAR') {
        await api.actualizarEstado(ventaId, {
          usuarioId: usuarioActivo.usuarioId,
          nuevoEstado: 'NO_CONCRETADA',
          motivoSinVenta,
        });
        notificar('Pedido marcado como NO_CONCRETADA.', 'exito');
      }
      setModalActivo(null);
      setCodigoOperacion('');
      setPinAutorizacion('');
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Filtros suaves */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'TODOS', label: `Todos (${ventas.length})` },
          { id: 'INCOMPLETO', label: 'Incompletos' },
          { id: 'EN_PROCESO', label: 'En Proceso' },
          { id: 'ENTREGABLE', label: 'Listos para Entregar' },
          { id: 'ENTREGADA', label: 'Entregadas' },
          { id: 'NO_CONCRETADA', label: 'No Concretadas' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltro(f.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
              filtro === f.id
                ? 'bg-[#2D2A26] text-white border-[#2D2A26]'
                : 'bg-white text-[#5C554B] border-[#E6E0D6] hover:bg-[#F4F1EA]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista de Tarjetas de Ventas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ventasFiltradas.map((detalle) => {
          const { venta, versionVigente, pagoYFiado, nombreCliente, nombreCreador, items } = detalle;
          const badge = BADGE_ESTADO[venta.estadoGeneral] || BADGE_ESTADO.EN_PROCESO;
          const cerrada = venta.estadoGeneral === 'ENTREGADA' || venta.estadoGeneral === 'NO_CONCRETADA';

          return (
            <div key={venta.ventaId} className="soft-card p-5 flex flex-col justify-between space-y-4">
              <div>
                {/* Cabecera de tarjeta */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-[#2D2A26]">{venta.codigoVenta}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#5C554B]">
                        v{venta.versionVigenteNum}
                      </span>
                      <span className="text-[11px] text-[#8C8478]">{venta.canal}</span>
                    </div>
                    <p className="text-xs text-[#6E675C] mt-0.5">
                      Cliente: <strong>{nombreCliente}</strong> · Atiende: {nombreCreador}
                    </p>
                  </div>
                  <span className={`text-[11px] font-semibold px-3 py-1 rounded-full border ${badge.bg}`}>
                    {badge.label}
                  </span>
                </div>

                {/* Lista resumida de productos */}
                <div className="mt-3 p-3 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6] space-y-1">
                  {items.map((it) => (
                    <div key={it.itemId} className="flex justify-between text-xs text-[#3D3934]">
                      <span>
                        {it.cantidad}x {it.nombreProducto}
                      </span>
                      <span className="font-medium">S/ {Number(it.subtotal).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-[#E6E0D6] flex justify-between items-center">
                    <span className="text-xs text-[#787166]">
                      Pago: <strong>{versionVigente?.medioPago}</strong>{' '}
                      {pagoYFiado ? `(${pagoYFiado.estado})` : ''}
                    </span>
                    <span className="text-sm font-bold text-[#2D2A26]">
                      S/ {Number(versionVigente?.montoTotal || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Indicadores operativos */}
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span
                    className={`px-2.5 py-1 rounded-full flex items-center gap-1 ${
                      versionVigente?.stockVerificado
                        ? 'bg-[#EEF6F0] text-[#2E5A3C]'
                        : 'bg-[#FFF5E6] text-[#8F5B14]'
                    }`}
                  >
                    {versionVigente?.stockVerificado ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Stock físico OK
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" /> Falta verificar stock físico
                      </>
                    )}
                  </span>

                  {pagoYFiado?.tipo === 'YAPE_PLIN' && pagoYFiado.codigoOperacion && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F3EFFA] text-[#533E7D]">
                      {pagoYFiado.billetera} Op: {pagoYFiado.codigoOperacion}
                    </span>
                  )}

                  {venta.motivoSinVenta && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FBECEC] text-[#8E3535]">
                      Motivo: {venta.motivoSinVenta}
                    </span>
                  )}
                </div>
              </div>

              {/* Botonera de Acciones según estado */}
              {!cerrada && (
                <div className="pt-3 border-t border-[#F0EDE6] flex flex-wrap gap-2">
                  {!versionVigente?.stockVerificado && (
                    <button
                      onClick={() =>
                        ejecutarAccionDirecta(
                          venta.ventaId,
                          { stockVerificado: true },
                          `Stock físico confirmado para ${venta.codigoVenta}.`
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#EDF5EF] hover:bg-[#DFECE2] text-[#2B593B] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <PackageCheck className="w-3.5 h-3.5" /> Confirmar Stock
                    </button>
                  )}

                  {pagoYFiado?.tipo === 'YAPE_PLIN' && pagoYFiado.estado === 'PENDIENTE' && (
                    <button
                      onClick={() => {
                        setBilletera(pagoYFiado.billetera || 'YAPE');
                        setModalActivo({ tipo: 'PAGO', venta: detalle });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#EFEAFA] hover:bg-[#E2D9F5] text-[#4C3678] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Verificar Abono
                    </button>
                  )}

                  {pagoYFiado?.tipo === 'FIADO' && pagoYFiado.estado === 'PENDIENTE' && (
                    <button
                      onClick={() => setModalActivo({ tipo: 'FIADO', venta: detalle })}
                      className="px-3 py-1.5 rounded-xl bg-[#FDECEB] hover:bg-[#F9D8D6] text-[#8E3535] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Autorizar Fiado (PIN)
                    </button>
                  )}

                  {venta.estadoGeneral === 'ENTREGABLE' && (
                    <button
                      onClick={() =>
                        ejecutarAccionDirecta(
                          venta.ventaId,
                          { nuevoEstado: 'ENTREGADA' },
                          `Pedido ${venta.codigoVenta} marcado como ENTREGADA.`
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#3A6349] hover:bg-[#2E503A] text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Entregar Pedido
                    </button>
                  )}

                  <button
                    onClick={() => onSeleccionarParaVersionar(detalle)}
                    className="px-3 py-1.5 rounded-xl bg-[#F5F2EC] hover:bg-[#EAE5DC] text-[#4A443C] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Nueva Versión
                  </button>

                  <button
                    onClick={() => setModalActivo({ tipo: 'CANCELAR', venta: detalle })}
                    className="px-3 py-1.5 rounded-xl hover:bg-[#FBECEC] text-[#9E4747] text-xs font-semibold flex items-center gap-1 ml-auto"
                  >
                    <Ban className="w-3.5 h-3.5" /> No Concretada
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Softly para Verificar Abono / Autorizar Fiado / Cancelar */}
      {modalActivo && (
        <div className="fixed inset-0 bg-[#2D2A26]/30 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleConfirmarModal} className="soft-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2A26]">
                {modalActivo.tipo === 'PAGO' &&
                  `Verificar Abono · ${modalActivo.venta.venta.codigoVenta}`}
                {modalActivo.tipo === 'FIADO' &&
                  `Autorización de Dueña · ${modalActivo.venta.venta.codigoVenta}`}
                {modalActivo.tipo === 'CANCELAR' &&
                  `Cerrar sin Venta · ${modalActivo.venta.venta.codigoVenta}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalActivo(null)}
                className="text-[#8C8478] hover:text-[#2D2A26]"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {modalActivo.tipo === 'PAGO' && (
              <div className="space-y-3">
                <p className="text-xs text-[#6E675C]">
                  Registra la evidencia visual del celular de la tienda (RSoI-F-02):
                </p>
                <select
                  value={billetera}
                  onChange={(e) => setBilletera(e.target.value)}
                  className="soft-pill-input w-full px-3.5 py-2 text-xs font-semibold"
                >
                  <option value="YAPE">Yape</option>
                  <option value="PLIN">Plin</option>
                </select>
                <input
                  type="text"
                  required
                  value={codigoOperacion}
                  onChange={(e) => setCodigoOperacion(e.target.value)}
                  placeholder="Código de operación (ej. 849201)"
                  className="soft-pill-input w-full px-3.5 py-2 text-xs"
                />
                <input
                  type="time"
                  value={horaAbono}
                  onChange={(e) => setHoraAbono(e.target.value)}
                  className="soft-pill-input w-full px-3.5 py-2 text-xs"
                />
              </div>
            )}

            {modalActivo.tipo === 'FIADO' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-[#FFF6E6] border border-[#F3D8A8] text-xs text-[#7D500D] flex gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Regla <strong>RSoI-C-01</strong>: El sistema detectó exceso de límite o plazo y
                    requiere el PIN personal de la Dueña para aprobar el fiado.
                  </span>
                </div>
                <input
                  type="password"
                  required
                  value={pinAutorizacion}
                  onChange={(e) => setPinAutorizacion(e.target.value)}
                  placeholder="Ingresa PIN de la Dueña"
                  className="soft-pill-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {modalActivo.tipo === 'CANCELAR' && (
              <div className="space-y-3">
                <p className="text-xs text-[#6E675C]">
                  Selecciona el motivo operativo por el cual no se concretó la venta:
                </p>
                <select
                  value={motivoSinVenta}
                  onChange={(e) => setMotivoSinVenta(e.target.value)}
                  className="soft-pill-input w-full px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="CLIENTE_DESISTIO">Cliente desistió del pedido</option>
                  <option value="SIN_STOCK_FISICO">Sin stock físico en estante</option>
                  <option value="FIADO_RECHAZADO">Fiado rechazado por límite/plazo</option>
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalActivo(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E675C] hover:bg-[#F3EFE8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#3A6349] text-white text-xs font-semibold hover:bg-[#2F523C]"
              >
                Confirmar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
import { useState } from 'react';
import {
  ShieldCheck, ShieldX, Users, History, UserPlus,
  ArrowDownCircle, ArrowUpCircle, XCircle
} from 'lucide-react';
import { api } from '../services/api';

export default function AuditoriaFiadosView({
  clientesFiado,
  auditoria,
  usuarioActivo,
  onRecargar,
  notificar,
}) {
  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefonoWhatsapp, setTelefonoWhatsapp] = useState('');
  const [limiteCredito, setLimiteCredito] = useState('50.00');
  const [saldoInicial, setSaldoInicial] = useState('0.00');

  const [modalMovimiento, setModalMovimiento] = useState(null); // { cliente, tipo: 'ABONO' | 'AUMENTO' }
  const [montoMov, setMontoMov] = useState('');
  const [notaMov, setNotaMov] = useState('');
  const [procesando, setProcesando] = useState(false);

  const handleCrearCliente = async (e) => {
    e.preventDefault();
    setProcesando(true);
    try {
      await api.crearClienteFiado({
        nombreCompleto,
        telefonoWhatsapp,
        limiteCredito: Number(limiteCredito || 50),
        plazoDias: 15,
        saldoInicial: Number(saldoInicial || 0),
        usuarioId: usuarioActivo?.usuarioId || 1,
      });
      notificar(`Cliente "${nombreCompleto}" agregado a la libreta de fiados.`, 'exito');
      setNombreCompleto('');
      setTelefonoWhatsapp('');
      setLimiteCredito('50.00');
      setSaldoInicial('0.00');
      setMostrarNuevoCliente(false);
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setProcesando(false);
    }
  };

  const handleConfirmarMovimiento = async (e) => {
    e.preventDefault();
    if (!modalMovimiento) return;
    setProcesando(true);
    try {
      await api.movimientoSaldoFiado(modalMovimiento.cliente.clienteId, {
        tipoMovimiento: modalMovimiento.tipo,
        monto: Number(montoMov),
        nota: notaMov,
        usuarioId: usuarioActivo?.usuarioId || 1,
      });
      notificar(
        modalMovimiento.tipo === 'ABONO'
          ? `Abono de S/ ${Number(montoMov).toFixed(2)} registrado.`
          : `Deuda aumentada en S/ ${Number(montoMov).toFixed(2)}.`,
        'exito'
      );
      setModalMovimiento(null);
      setMontoMov('');
      setNotaMov('');
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setProcesando(false);
    }
  };

  const calcularSaldoResultante = () => {
    if (!modalMovimiento) return 0;
    const actual = Number(modalMovimiento.cliente.saldoActual || 0);
    const monto = Number(montoMov || 0);
    if (modalMovimiento.tipo === 'ABONO') {
      return Math.max(0, actual - monto);
    }
    return actual + monto;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cartera de Clientes Fiado */}
      <div className="lg:col-span-6 space-y-4">
        <div className="soft-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3A6349]" />
              <h2 className="text-base font-bold text-[#2D2A26]">Cartera de Fiados Activos</h2>
            </div>

            <button
              onClick={() => setMostrarNuevoCliente(!mostrarNuevoCliente)}
              className="px-3.5 py-2 rounded-xl bg-[#3A6349] hover:bg-[#2E503A] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {mostrarNuevoCliente ? 'Cerrar' : 'Agregar Cliente'}
            </button>
          </div>

          {/* Formulario rápido Nuevo Cliente */}
          {mostrarNuevoCliente && (
            <form
              onSubmit={handleCrearCliente}
              className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E4DFD5] space-y-3"
            >
              <p className="text-xs font-bold text-[#2D2A26]">Nuevo Cliente Autorizado para Fiado</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Nombre completo *"
                  className="soft-pill-input px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={telefonoWhatsapp}
                  onChange={(e) => setTelefonoWhatsapp(e.target.value)}
                  placeholder="WhatsApp / Celular *"
                  className="soft-pill-input px-3.5 py-2 text-xs"
                />
                <div>
                  <label className="block text-[10px] text-[#787166] mb-0.5">
                    Límite Crédito (S/)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    value={limiteCredito}
                    onChange={(e) => setLimiteCredito(e.target.value)}
                    className="soft-pill-input w-full px-3.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#787166] mb-0.5">
                    Deuda inicial previa (S/)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="0"
                    value={saldoInicial}
                    onChange={(e) => setSaldoInicial(e.target.value)}
                    className="soft-pill-input w-full px-3.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={procesando}
                  className="px-4 py-2 rounded-xl bg-[#3A6349] text-white text-xs font-semibold"
                >
                  {procesando ? 'Registrando...' : 'Guardar Cliente'}
                </button>
              </div>
            </form>
          )}

          {/* Listado de clientes con abonos y aumentos */}
          <div className="space-y-3">
            {clientesFiado.map((c) => {
              const saldo = Number(c.saldoActual || 0);
              const limite = Number(c.limiteCredito || 50);
              const porcentaje = Math.min(100, Math.round((saldo / limite) * 100));
              const excedido = saldo > limite;

              return (
                <div
                  key={c.clienteId}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#ECE8E0] space-y-3"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#2D2A26]">{c.nombreCompleto}</p>
                      <p className="text-[11px] text-[#787166]">
                        WhatsApp: {c.telefonoWhatsapp} · Plazo máx: {c.plazoDias} días
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          saldo === 0
                            ? 'bg-[#EAF5EE] text-[#2D6240]'
                            : excedido
                            ? 'bg-[#FBECEC] text-[#963A3A]'
                            : 'bg-[#FFF4E5] text-[#9A5B13]'
                        }`}
                      >
                        Debe: S/ {saldo.toFixed(2)}
                      </span>
                      <p className="text-[10px] text-[#8C8478] mt-1">
                        Límite: S/ {limite.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-[#E6E0D6] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        excedido ? 'bg-[#C45B5B]' : 'bg-[#4E7E60]'
                      }`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>

                  {/* Botones de Abonar (-) y Aumentar Deuda (+) */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {saldo > 0 && (
                      <button
                        onClick={() => {
                          setMontoMov('');
                          setNotaMov('');
                          setModalMovimiento({ cliente: c, tipo: 'ABONO' });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#EAF5EE] hover:bg-[#D8EDE0] text-[#2D6240] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <ArrowDownCircle className="w-3.5 h-3.5" /> Abonar (-)
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setMontoMov('');
                        setNotaMov('');
                        setModalMovimiento({ cliente: c, tipo: 'AUMENTO' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FFF4E5] hover:bg-[#F7E5C8] text-[#9A5B13] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" /> Aumentar (+)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bitácora Inmutable de Auditoría (RSoI-D-01) */}
      <div className="lg:col-span-6">
        <div className="soft-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#3A6349]" />
              <h2 className="text-base font-bold text-[#2D2A26]">
                Bitácora Inmutable de Eventos (RSoI-D-01)
              </h2>
            </div>
            <span className="text-[11px] px-3 py-1 rounded-full bg-[#F3EFE8] text-[#6E675C]">
              Trigger SQL Server
            </span>
          </div>

          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {auditoria.map((ev) => {
              const esExito = ev.resultado === 'EXITO';
              return (
                <div
                  key={ev.eventoId}
                  className="p-3.5 rounded-2xl bg-[#FDFCFA] border border-[#ECE8E0] flex items-start gap-3"
                >
                  {esExito ? (
                    <ShieldCheck className="w-4 h-4 text-[#3A6349] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldX className="w-4 h-4 text-[#B54B4B] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2D2A26]">{ev.tipoEvento}</span>
                      <span className="text-[11px] text-[#8C8478]">
                        {new Date(ev.fechaHora).toLocaleString('es-PE')}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C554B] mt-0.5">{ev.detalle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal para registrar Abono o Aumento de Deuda */}
      {modalMovimiento && (
        <div className="fixed inset-0 bg-[#2D2A26]/30 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleConfirmarMovimiento} className="soft-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2A26]">
                {modalMovimiento.tipo === 'ABONO'
                  ? `Registrar Abono · ${modalMovimiento.cliente.nombreCompleto}`
                  : `Aumentar Deuda · ${modalMovimiento.cliente.nombreCompleto}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMovimiento(null)}
                className="text-[#8C8478] hover:text-[#2D2A26]"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6] flex justify-between text-xs">
              <span className="text-[#6E675C]">Deuda actual:</span>
              <span className="font-bold text-[#2D2A26]">
                S/ {Number(modalMovimiento.cliente.saldoActual || 0).toFixed(2)}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                {modalMovimiento.tipo === 'ABONO'
                  ? 'Monto que entrega el cliente hoy (S/) *'
                  : 'Monto adicional a fiar (S/) *'}
              </label>
              <input
                type="number"
                step="0.10"
                min="0.10"
                max={
                  modalMovimiento.tipo === 'ABONO'
                    ? Number(modalMovimiento.cliente.saldoActual || 0)
                    : undefined
                }
                required
                value={montoMov}
                onChange={(e) => setMontoMov(e.target.value)}
                placeholder="Ej. 15.00"
                className="soft-pill-input w-full px-3.5 py-2.5 text-sm font-bold"
              />
            </div>

            {Number(montoMov) > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#EAF5EE] border border-[#CBE3D3] flex justify-between items-center text-xs">
                <span className="text-[#2D6240] font-semibold">
                  {modalMovimiento.tipo === 'ABONO' ? 'Aún falta cancelar:' : 'Nueva deuda total:'}
                </span>
                <span className="text-base font-bold text-[#2D6240]">
                  S/ {calcularSaldoResultante().toFixed(2)}
                </span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Nota o detalle (opcional)
              </label>
              <input
                type="text"
                value={notaMov}
                onChange={(e) => setNotaMov(e.target.value)}
                placeholder="Ej. Pagó en efectivo en mostrador"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMovimiento(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E675C] hover:bg-[#F3EFE8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={procesando}
                className="px-5 py-2 rounded-xl bg-[#3A6349] text-white text-xs font-semibold hover:bg-[#2F523C]"
              >
                {procesando ? 'Guardando...' : 'Confirmar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
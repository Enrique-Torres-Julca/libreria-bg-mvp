import { useState, useMemo, useEffect } from 'react';
import {
  Search, Plus, Minus, Trash2, CheckCircle2, AlertTriangle,
  Wallet, Smartphone, BookOpenCheck, ShieldAlert, Sparkles, X
} from 'lucide-react';
import { api } from '../services/api';

export default function NuevaVentaView({
  productos,
  clientesFiado,
  usuarioActivo,
  ventaParaVersionar,
  onCancelarVersion,
  onVentaGuardada,
  notificar,
}) {
  const [busqueda, setBusqueda] = useState('');
  const [canal, setCanal] = useState('MOSTRADOR');
  const [medioPago, setMedioPago] = useState('EFECTIVO');
  const [stockVerificado, setStockVerificado] = useState(true);
  const [clienteId, setClienteId] = useState('');
  const [notaCliente, setNotaCliente] = useState('');

  // Evidencia Yape/Plin (RSoI-F-02)
  const [billetera, setBilletera] = useState('YAPE');
  const [codigoOperacion, setCodigoOperacion] = useState('');
  const [horaAbono, setHoraAbono] = useState('');

  // Autorización excepción fiado (RSoI-C-01)
  const [pinAutorizacion, setPinAutorizacion] = useState('');
  const [motivoCambio, setMotivoCambio] = useState('');

  const [carrito, setCarrito] = useState([]);
  const [enviando, setEnviando] = useState(false);

  // Precargar datos si se está creando una nueva versión de un pedido existente
  useEffect(() => {
    if (ventaParaVersionar) {
      const { venta, versionVigente, pagoYFiado, items } = ventaParaVersionar;
      setCanal(venta.canal || 'MOSTRADOR');
      setMedioPago(versionVigente?.medioPago || 'EFECTIVO');
      setStockVerificado(Boolean(versionVigente?.stockVerificado));
      setClienteId(venta.clienteId ? String(venta.clienteId) : '');
      setNotaCliente(venta.notaCliente || '');
      setBilletera(pagoYFiado?.billetera || 'YAPE');
      setCodigoOperacion(pagoYFiado?.codigoOperacion || '');
      setHoraAbono(pagoYFiado?.horaAbono || '');
      setMotivoCambio('');
      setPinAutorizacion('');
      setCarrito(
        (items || []).map((it) => ({
          productoId: it.productoId,
          nombre: it.nombreProducto,
          sku: it.sku,
          precioUnitario: Number(it.precioAplicado),
          cantidad: it.cantidad,
        }))
      );
    }
  }, [ventaParaVersionar]);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q)
    );
  }, [productos, busqueda]);

  const totalCarrito = useMemo(
    () => carrito.reduce((acc, item) => acc + item.precioUnitario * item.cantidad, 0),
    [carrito]
  );

  // Evaluación preventiva de fiado en tiempo real (RSoI-C-01)
  const analisisFiado = useMemo(() => {
    if (medioPago !== 'FIADO' || !clienteId) return null;
    const cliente = clientesFiado.find((c) => String(c.clienteId) === String(clienteId));
    if (!cliente) return null;

    const saldoActual = Number(cliente.saldoActual);
    const limite = Number(cliente.limiteCredito);
    const saldoProyectado = saldoActual + totalCarrito;
    const superoLimite = saldoProyectado > limite;

    let diasAntiguedad = 0;
    if (cliente.fechaDeudaMasAntigua) {
      const diffMs = Date.now() - new Date(cliente.fechaDeudaMasAntigua).getTime();
      diasAntiguedad = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    }
    const superoPlazo = cliente.fechaDeudaMasAntigua && diasAntiguedad > cliente.plazoDias;

    return {
      cliente,
      saldoActual,
      limite,
      saldoProyectado,
      superoLimite,
      superoPlazo,
      diasAntiguedad,
      requiereAutorizacion: superoLimite || superoPlazo,
    };
  }, [medioPago, clienteId, clientesFiado, totalCarrito]);

  const agregarProducto = (prod) => {
    setCarrito((prev) => {
      const existe = prev.find((i) => i.productoId === prod.productoId);
      if (existe) {
        return prev.map((i) =>
          i.productoId === prod.productoId ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productoId: prod.productoId,
          nombre: prod.nombre,
          sku: prod.sku,
          precioUnitario: Number(prod.precioUnitario),
          cantidad: 1,
        },
      ];
    });
  };

  const cambiarCantidad = (productoId, delta) => {
    setCarrito((prev) =>
      prev
        .map((i) => (i.productoId === productoId ? { ...i, cantidad: i.cantidad + delta } : i))
        .filter((i) => i.cantidad > 0)
    );
  };

  const limpiarFormulario = () => {
    setCarrito([]);
    setNotaCliente('');
    setCodigoOperacion('');
    setHoraAbono('');
    setPinAutorizacion('');
    setMotivoCambio('');
    if (onCancelarVersion) onCancelarVersion();
  };

  const handleRegistrar = async (e) => {
    e.preventDefault();
    if (!usuarioActivo) return notificar('Selecciona un usuario activo en la cabecera.', 'error');
    if (carrito.length === 0) return notificar('Agrega al menos un producto al pedido.', 'error');

    const payload = {
      canal,
      medioPago,
      stockVerificado,
      clienteId: medioPago === 'FIADO' && clienteId ? Number(clienteId) : null,
      notaCliente,
      usuarioId: usuarioActivo.usuarioId,
      billetera: medioPago === 'YAPE_PLIN' ? billetera : null,
      codigoOperacion: medioPago === 'YAPE_PLIN' ? codigoOperacion : null,
      horaAbono: medioPago === 'YAPE_PLIN' ? horaAbono : null,
      pinAutorizacion: medioPago === 'FIADO' ? pinAutorizacion : null,
      motivoCambio: ventaParaVersionar ? motivoCambio : null,
      items: carrito.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
    };

    try {
      setEnviando(true);
      const res = ventaParaVersionar
        ? await api.crearNuevaVersion(ventaParaVersionar.venta.ventaId, payload)
        : await api.crearVenta(payload);

      notificar(
        ventaParaVersionar
          ? `Nueva versión v${res.venta.versionVigenteNum} guardada para ${res.venta.codigoVenta}.`
          : `Pedido ${res.venta.codigoVenta} registrado (${res.venta.estadoGeneral}).`,
        'exito'
      );
      limpiarFormulario();
      onVentaGuardada();
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Columna Izquierda: Catálogo Referencial */}
      <div className="lg:col-span-7 space-y-4">
        <div className="soft-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-[#2D2A26]">Catálogo Librería B&G</h2>
              <p className="text-xs text-[#787166]">
                Precios referenciales · El stock físico se confirma en estante (RSoI-C-01)
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#8C8478] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cuaderno, SKU..."
                className="soft-pill-input w-full pl-10 pr-4 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
            {productosFiltrados.map((prod) => (
              <button
                key={prod.productoId}
                type="button"
                onClick={() => agregarProducto(prod)}
                className="text-left p-4 rounded-2xl border border-[#ECE8E0] bg-[#FDFCFA] hover:bg-[#F3F6F1] hover:border-[#B9CEBF] transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#665F55]">
                      {prod.categoria}
                    </span>
                    <span className="text-[11px] text-[#8C8478]">
                      Ref: {prod.stockReferencial} und.
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-[#2D2A26] group-hover:text-[#2E4F3A] mt-1">
                    {prod.nombre}
                  </p>
                </div>
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#F2EFE9]">
                  <span className="text-xs text-[#8C8478]">{prod.sku}</span>
                  <span className="text-sm font-bold text-[#3A6349]">
                    S/ {Number(prod.precioUnitario).toFixed(2)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Columna Derecha: Resumen del Pedido y Cobro */}
      <form onSubmit={handleRegistrar} className="lg:col-span-5 space-y-4">
        <div className="soft-card p-6 space-y-5">
          {ventaParaVersionar && (
            <div className="p-3.5 rounded-2xl bg-[#FFF6E6] border border-[#F3D8A8] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#8A5A10]">
                  Editando {ventaParaVersionar.venta.codigoVenta} → Nueva Versión v
                  {ventaParaVersionar.venta.versionVigenteNum + 1}
                </p>
                <p className="text-[11px] text-[#9E6B1B]">
                  La versión anterior quedará guardada como SIN_VIGENCIA.
                </p>
              </div>
              <button
                type="button"
                onClick={limpiarFormulario}
                className="p-1.5 rounded-full hover:bg-[#FBE9C6] text-[#8A5A10]"
                title="Cancelar edición"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Canal de atención */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#2D2A26]">Detalle del Pedido</span>
            <div className="inline-flex p-1 rounded-full bg-[#F3EFE8] border border-[#E6E0D6]">
              {['MOSTRADOR', 'WHATSAPP'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCanal(c)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    canal === c
                      ? 'bg-[#FFFFFF] text-[#2D2A26] shadow-xs'
                      : 'text-[#787166] hover:text-[#2D2A26]'
                  }`}
                >
                  {c === 'MOSTRADOR' ? 'Mostrador' : 'WhatsApp'}
                </button>
              ))}
            </div>
          </div>

          {/* Ítems seleccionados */}
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {carrito.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#FAF8F5] border border-dashed border-[#E2DDD3]">
                <p className="text-xs text-[#8C8478]">
                  Selecciona productos del catálogo para armar el pedido
                </p>
              </div>
            ) : (
              carrito.map((item) => (
                <div
                  key={item.productoId}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#FAF8F5] border border-[#ECE8E0]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#2D2A26] truncate">{item.nombre}</p>
                    <p className="text-[11px] text-[#787166]">
                      S/ {item.precioUnitario.toFixed(2)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.productoId, -1)}
                      className="w-7 h-7 rounded-full bg-white border border-[#E2DDD3] flex items-center justify-center hover:bg-[#F3EFE8]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{item.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.productoId, 1)}
                      className="w-7 h-7 rounded-full bg-white border border-[#E2DDD3] flex items-center justify-center hover:bg-[#F3EFE8]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cambiarCantidad(item.productoId, -item.cantidad)}
                      className="p-1.5 text-[#B5655D] hover:bg-[#FBECEB] rounded-full ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Motivo de cambio si es nueva versión */}
          {ventaParaVersionar && (
            <div>
              <label className="block text-xs font-semibold text-[#5C554B] mb-1">
                Motivo del cambio (obligatorio para versionar)
              </label>
              <input
                type="text"
                required
                value={motivoCambio}
                onChange={(e) => setMotivoCambio(e.target.value)}
                placeholder="Ej. Cliente agregó 2 lapiceros más"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>
          )}

          {/* Verificación humana de stock */}
          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F4F8F5] border border-[#DCE8DF] cursor-pointer">
            <input
              type="checkbox"
              checked={stockVerificado}
              onChange={(e) => setStockVerificado(e.target.checked)}
              className="mt-0.5 accent-[#4D7C5E] w-4 h-4 rounded"
            />
            <div>
              <p className="text-xs font-semibold text-[#2E4F3A]">
                Stock físico confirmado en estante
              </p>
              <p className="text-[11px] text-[#5C7A66]">
                Si aún no se revisa físicamente, quedará EN_PROCESO antes de entregar.
              </p>
            </div>
          </label>

          {/* Selector de Medio de Pago */}
          <div>
            <label className="block text-xs font-semibold text-[#5C554B] mb-2">Medio de Cobro</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'EFECTIVO', label: 'Efectivo', icon: Wallet },
                { id: 'YAPE_PLIN', label: 'Yape / Plin', icon: Smartphone },
                { id: 'FIADO', label: 'Fiado', icon: BookOpenCheck },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMedioPago(id)}
                  className={`py-2.5 px-2 rounded-2xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                    medioPago === id
                      ? 'bg-[#3A6349] text-white border-[#3A6349] shadow-xs'
                      : 'bg-[#FAF8F5] text-[#5C554B] border-[#E6E0D6] hover:bg-[#F1EDE6]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Bloque condicional: YAPE / PLIN (RSoI-F-02) */}
          {medioPago === 'YAPE_PLIN' && (
            <div className="p-4 rounded-2xl bg-[#F6F4FA] border border-[#E3DDF0] space-y-3">
              <p className="text-xs font-bold text-[#4F3D73]">
                Evidencia de Abono Digital (RSoI-F-02)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={billetera}
                  onChange={(e) => setBilletera(e.target.value)}
                  className="soft-pill-input px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="YAPE">Yape</option>
                  <option value="PLIN">Plin</option>
                </select>
                <input
                  type="text"
                  value={codigoOperacion}
                  onChange={(e) => setCodigoOperacion(e.target.value)}
                  placeholder="N° Operación"
                  className="soft-pill-input px-3 py-2 text-xs"
                />
                <input
                  type="time"
                  value={horaAbono}
                  onChange={(e) => setHoraAbono(e.target.value)}
                  className="soft-pill-input px-2.5 py-2 text-xs"
                />
              </div>
              <p className="text-[11px] text-[#6B5B8C]">
                Si dejas el código vacío, la venta se guardará como <strong>INCOMPLETO</strong> hasta
                confirmar el abono.
              </p>
            </div>
          )}

          {/* Bloque condicional: FIADO (RSoI-C-01) */}
          {medioPago === 'FIADO' && (
            <div className="p-4 rounded-2xl bg-[#FDF7F2] border border-[#F0DFD1] space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#7A4B2A] mb-1">
                  Cliente de Cartera Fiado
                </label>
                <select
                  required
                  value={clienteId}
                  onChange={(e) => setClienteId(e.target.value)}
                  className="soft-pill-input w-full px-3 py-2 text-xs"
                >
                  <option value="">-- Seleccionar cliente --</option>
                  {clientesFiado.map((c) => (
                    <option key={c.clienteId} value={c.clienteId}>
                      {c.nombreCompleto} (Saldo: S/ {Number(c.saldoActual).toFixed(2)} / Lím: S/{' '}
                      {Number(c.limiteCredito).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              {analisisFiado && (
                <div
                  className={`p-3 rounded-xl text-xs space-y-2 ${
                    analisisFiado.requiereAutorizacion
                      ? 'bg-[#FDECEC] border border-[#F5C6C6] text-[#8E3535]'
                      : 'bg-[#EEF6F0] border border-[#D4E7D9] text-[#2E5A3C]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {analisisFiado.requiereAutorizacion ? (
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold">
                        {analisisFiado.requiereAutorizacion
                          ? 'Alerta RSoI-C-01: Supera límite o plazo de crédito'
                          : 'Dentro del límite y plazo permitido'}
                      </p>
                      <p className="text-[11px] opacity-90">
                        Saldo proyectado: S/ {analisisFiado.saldoProyectado.toFixed(2)} (Límite: S/{' '}
                        {analisisFiado.limite.toFixed(2)}) · Deuda más antigua:{' '}
                        {analisisFiado.diasAntiguedad} días (Plazo: {analisisFiado.cliente.plazoDias}d)
                      </p>
                    </div>
                  </div>

                  {analisisFiado.requiereAutorizacion && (
                    <div className="pt-1">
                      <input
                        type="password"
                        value={pinAutorizacion}
                        onChange={(e) => setPinAutorizacion(e.target.value)}
                        placeholder="PIN Dueña (opcional ahora, o quedará INCOMPLETO)"
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E8B4B4] text-xs text-[#2D2A26]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Nota rápida */}
          <input
            type="text"
            value={notaCliente}
            onChange={(e) => setNotaCliente(e.target.value)}
            placeholder="Nota opcional (ej. Recoge mamá a las 5pm)"
            className="soft-pill-input w-full px-3.5 py-2 text-xs"
          />

          {/* Total y Botón Principal */}
          <div className="pt-3 border-t border-[#ECE8E0] flex items-center justify-between">
            <div>
              <span className="text-xs text-[#787166] block">Total Versión Vigente</span>
              <span className="text-2xl font-bold text-[#2D2A26]">
                S/ {totalCarrito.toFixed(2)}
              </span>
            </div>
            <button
              type="submit"
              disabled={enviando || carrito.length === 0}
              className="px-6 py-3 rounded-2xl bg-[#3A6349] hover:bg-[#2F523C] disabled:opacity-40 text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {enviando
                ? 'Guardando...'
                : ventaParaVersionar
                ? 'Guardar Versión'
                : 'Registrar Pedido'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
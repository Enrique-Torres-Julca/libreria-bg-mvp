import { useState } from 'react';
import { Package, Plus, Search, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { api } from '../services/api';

export default function StockView({ productos, usuarioActivo, onRecargar, notificar }) {
  const [busqueda, setBusqueda] = useState('');
  const [mostrarForm, setMostrarForm] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [sku, setSku] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('Cuadernos');
  const [precioUnitario, setPrecioUnitario] = useState('');
  const [costoUnitario, setCostoUnitario] = useState('');
  const [stockInicial, setStockInicial] = useState('');

  const productosFiltrados = productos.filter((p) => {
    const q = busqueda.toLowerCase();
    return (
      p.nombre.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q)
    );
  });

  const totalUnidades = productos.reduce((acc, p) => acc + Number(p.stockReferencial || 0), 0);
  const stockBajoCount = productos.filter(
    (p) => Number(p.stockReferencial) > 0 && Number(p.stockReferencial) <= 10
  ).length;
  const agotadosCount = productos.filter((p) => Number(p.stockReferencial) === 0).length;

  const handleCrearProducto = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.crearProducto({
        sku: sku.trim() || null,
        nombre,
        categoria,
        precioUnitario: Number(precioUnitario),
        costoUnitario: Number(costoUnitario || 0),
        stockReferencial: Number(stockInicial || 0),
        usuarioId: usuarioActivo?.usuarioId || 1,
      });
      notificar(`Producto "${nombre}" agregado al inventario.`, 'exito');
      setSku('');
      setNombre('');
      setPrecioUnitario('');
      setCostoUnitario('');
      setStockInicial('');
      setMostrarForm(false);
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const handleAjustarStock = async (producto, delta) => {
    try {
      await api.ajustarStock(producto.productoId, {
        cantidadDelta: delta,
        motivo: delta > 0 ? 'Reposición en tienda' : 'Ajuste manual',
        usuarioId: usuarioActivo?.usuarioId || 1,
      });
      notificar(
        `Stock de ${producto.nombre} actualizado (${delta > 0 ? '+' : ''}${delta} und.).`,
        'exito'
      );
      onRecargar();
    } catch (err) {
      notificar(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="soft-card p-5">
          <p className="text-xs text-[#787166]">Productos en catálogo</p>
          <p className="text-2xl font-bold text-[#2D2A26] mt-1">{productos.length}</p>
        </div>
        <div className="soft-card p-5">
          <p className="text-xs text-[#787166]">Unidades totales físicas</p>
          <p className="text-2xl font-bold text-[#3A6349] mt-1">{totalUnidades} und.</p>
        </div>
        <div className="soft-card p-5">
          <p className="text-xs text-[#787166]">Stock bajo (≤ 10 und.)</p>
          <p className="text-2xl font-bold text-[#B86B14] mt-1">{stockBajoCount}</p>
        </div>
        <div className="soft-card p-5">
          <p className="text-xs text-[#787166]">Agotados (0 und.)</p>
          <p className="text-2xl font-bold text-[#963A3A] mt-1">{agotadosCount}</p>
        </div>
      </div>

      {/* Barra de búsqueda y botón Nuevo Producto */}
      <div className="soft-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8C8478] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, SKU o categoría..."
            className="soft-pill-input w-full pl-10 pr-4 py-2 text-xs"
          />
        </div>

        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="px-4 py-2.5 rounded-2xl bg-[#3A6349] hover:bg-[#2E503A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {mostrarForm ? 'Cerrar formulario' : 'Agregar Producto'}
        </button>
      </div>

      {/* Formulario Nuevo Producto */}
      {mostrarForm && (
        <form onSubmit={handleCrearProducto} className="soft-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#3A6349]" />
            <h3 className="text-sm font-bold text-[#2D2A26]">Registrar Nuevo Producto en Catálogo</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Nombre del producto *
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Cuaderno Espiral A4 80h"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="soft-pill-input w-full px-3.5 py-2 text-xs font-semibold"
              >
                <option value="Cuadernos">Cuadernos</option>
                <option value="Escritura">Escritura</option>
                <option value="Papelería">Papelería</option>
                <option value="Archivo">Archivo</option>
                <option value="Geometría">Geometría</option>
                <option value="Manualidades">Manualidades</option>
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Código SKU (opcional)
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Automático (ej. LIB-009)"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Precio Venta (S/) *
              </label>
              <input
                type="number"
                step="0.10"
                min="0"
                required
                value={precioUnitario}
                onChange={(e) => setPrecioUnitario(e.target.value)}
                placeholder="Ej. 7.50"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Costo Compra (S/) *
              </label>
              <input
                type="number"
                step="0.10"
                min="0"
                required
                value={costoUnitario}
                onChange={(e) => setCostoUnitario(e.target.value)}
                placeholder="Ej. 4.80"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6E675C] mb-1">
                Stock Inicial (und.) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stockInicial}
                onChange={(e) => setStockInicial(e.target.value)}
                placeholder="Ej. 24"
                className="soft-pill-input w-full px-3.5 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#6E675C] hover:bg-[#F3EFE8]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="px-5 py-2 rounded-xl bg-[#3A6349] hover:bg-[#2E503A] text-white text-xs font-semibold disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      )}

      {/* Tabla de Inventario */}
      <div className="soft-card overflow-hidden">
        <div className="p-5 border-b border-[#EFECE6] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#2D2A26]">
            Inventario Actual (descuento automático al entregar pedido)
          </h2>
          <span className="text-[11px] text-[#787166]">{productosFiltrados.length} ítems</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#EFECE6] text-[11px] font-bold text-[#787166] uppercase">
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4 text-right">Precio Venta</th>
                <th className="py-3 px-4 text-right">Costo / Margen</th>
                <th className="py-3 px-4 text-center">Estado Stock</th>
                <th className="py-3 px-4 text-right">Reponer / Ajustar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE9] text-xs">
              {productosFiltrados.map((p) => {
                const stock = Number(p.stockReferencial || 0);
                const precio = Number(p.precioUnitario || 0);
                const costo = Number(p.costoUnitario || 0);
                const margen = precio - costo;

                return (
                  <tr key={p.productoId} className="hover:bg-[#FDFCFA]">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#2D2A26]">{p.nombre}</p>
                      <p className="text-[11px] text-[#8C8478]">{p.sku}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-[#F3EFE8] text-[#5C554B] text-[11px]">
                        {p.categoria}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#2D2A26]">
                      S/ {precio.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <p className="text-[#6E675C]">Costo: S/ {costo.toFixed(2)}</p>
                      <p className="text-[11px] font-semibold text-[#3A6349] flex items-center justify-end gap-1">
                        <TrendingUp className="w-3 h-3" /> +S/ {margen.toFixed(2)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {stock === 0 ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FBECEC] text-[#963A3A] font-bold text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Agotado (0)
                        </span>
                      ) : stock <= 10 ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFF4E5] text-[#9A5B13] font-bold text-[11px]">
                          <AlertTriangle className="w-3 h-3" /> Bajo ({stock} und.)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#2D6240] font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> {stock} und.
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {stock > 0 && (
                          <button
                            onClick={() => handleAjustarStock(p, -1)}
                            className="px-2.5 py-1 rounded-lg bg-[#FBECEC] hover:bg-[#F5D6D6] text-[#963A3A] font-bold text-[11px]"
                            title="Descontar 1 unidad por ajuste"
                          >
                            -1
                          </button>
                        )}
                        <button
                          onClick={() => handleAjustarStock(p, 1)}
                          className="px-2.5 py-1 rounded-lg bg-[#EDF5EF] hover:bg-[#DFECE2] text-[#2B593B] font-bold text-[11px]"
                        >
                          +1
                        </button>
                        <button
                          onClick={() => handleAjustarStock(p, 5)}
                          className="px-2.5 py-1 rounded-lg bg-[#EDF5EF] hover:bg-[#DFECE2] text-[#2B593B] font-bold text-[11px]"
                        >
                          +5
                        </button>
                        <button
                          onClick={() => handleAjustarStock(p, 10)}
                          className="px-2.5 py-1 rounded-lg bg-[#3A6349] hover:bg-[#2E503A] text-white font-bold text-[11px]"
                        >
                          +10
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
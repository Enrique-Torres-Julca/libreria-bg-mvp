const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo completar la operación.');
  }
  return data;
}

export const api = {
  obtenerContextoInicial: () => request('/catalogo/inicial'),
  listarVentas: () => request('/ventas'),
  crearVenta: (payload) =>
    request('/ventas', { method: 'POST', body: JSON.stringify(payload) }),
  crearNuevaVersion: (ventaId, payload) =>
    request(`/ventas/${ventaId}/versiones`, { method: 'POST', body: JSON.stringify(payload) }),
  verificarPago: (ventaId, payload) =>
    request(`/ventas/${ventaId}/verificar-pago`, { method: 'PATCH', body: JSON.stringify(payload) }),
  autorizarFiado: (ventaId, payload) =>
    request(`/ventas/${ventaId}/autorizar-fiado`, { method: 'PATCH', body: JSON.stringify(payload) }),
  actualizarEstado: (ventaId, payload) =>
    request(`/ventas/${ventaId}/estado`, { method: 'PATCH', body: JSON.stringify(payload) }),
// --- Módulo Stock ---
  crearProducto: (payload) =>
    request('/productos', { method: 'POST', body: JSON.stringify(payload) }),
  ajustarStock: (productoId, payload) =>
    request(`/productos/${productoId}/stock`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // --- Módulo Fiados ---
  crearClienteFiado: (payload) =>
    request('/fiados/clientes', { method: 'POST', body: JSON.stringify(payload) }),
  movimientoSaldoFiado: (clienteId, payload) =>
    request(`/fiados/clientes/${clienteId}/saldo`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // --- Módulo Economía ---
  obtenerResumenEconomia: () => request('/economia/resumen'),
};
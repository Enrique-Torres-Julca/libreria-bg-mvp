import { Wallet, TrendingUp, Calendar, BarChart3, Banknote, Smartphone, BookOpen } from 'lucide-react';

export default function EconomiaView({ resumen }) {
  if (!resumen) {
    return (
      <div className="soft-card p-8 text-center text-xs text-[#787166]">
        Calculando métricas económicas desde SQL Server...
      </div>
    );
  }

  const { hoy, semana, general, pendientePorCobrarFiados, porMedioPago, diasSemana } = resumen;
  const maxIngresoDia = Math.max(
    1,
    ...(diasSemana || []).map((d) => Number(d.ingresos || 0))
  );

  const tarjetas = [
    {
      titulo: 'Ganancia y Ventas de Hoy',
      icono: Calendar,
      datos: hoy,
      acento: 'bg-[#EAF5EE] text-[#2D6240]',
    },
    {
      titulo: 'Últimos 7 Días (Semanal)',
      icono: BarChart3,
      datos: semana,
      acento: 'bg-[#EEF3F8] text-[#3B5B78]',
    },
    {
      titulo: 'Acumulado General',
      icono: TrendingUp,
      datos: general,
      acento: 'bg-[#F3EFFA] text-[#533E7D]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 3 Bloques principales: Hoy, Semana, General */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {tarjetas.map((t) => {
          const Icono = t.icono;
          const ingresos = Number(t.datos?.ingresos || 0);
          const costos = Number(t.datos?.costos || 0);
          const ganancia = Number(t.datos?.ganancia || 0);
          const ventas = t.datos?.cantidadVentas || 0;

          return (
            <div key={t.titulo} className="soft-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#2D2A26]">{t.titulo}</span>
                <span className={`p-2 rounded-xl ${t.acento}`}>
                  <Icono className="w-4 h-4" />
                </span>
              </div>

              <div>
                <p className="text-[11px] text-[#787166]">Ganancia Neta Real</p>
                <p className="text-2xl font-bold text-[#3A6349]">S/ {ganancia.toFixed(2)}</p>
              </div>

              <div className="pt-3 border-t border-[#EFECE6] grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-[10px] text-[#8C8478]">Ventas Totales</p>
                  <p className="font-bold text-[#2D2A26]">S/ {ingresos.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#8C8478]">Costo Mercad.</p>
                  <p className="font-semibold text-[#6E675C]">S/ {costos.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#8C8478]">Pedidos</p>
                  <p className="font-bold text-[#2D2A26]">{ventas}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráfico semanal y Desglose por Medio de Pago */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gráfico de barras últimos 7 días */}
        <div className="lg:col-span-7 soft-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#2D2A26]">Evolución Diaria (Últimos 7 días)</h3>
              <p className="text-[11px] text-[#787166]">
                Solo contabiliza pedidos cerrados en estado <strong>ENTREGADA</strong>
              </p>
            </div>
            <Wallet className="w-5 h-5 text-[#3A6349]" />
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-48 pt-4 px-2 bg-[#FAF8F5] rounded-2xl border border-[#EFECE6]">
            {(diasSemana || []).map((dia) => {
              const ing = Number(dia.ingresos || 0);
              const gan = Number(dia.ganancia || 0);
              const altoPct = Math.max(8, Math.round((ing / maxIngresoDia) * 100));

              return (
                <div key={dia.fecha} className="flex flex-col items-center h-full justify-end pb-3">
                  <span className="text-[10px] font-bold text-[#2D2A26] mb-1">
                    {ing > 0 ? `S/${ing.toFixed(0)}` : '—'}
                  </span>
                  <div
                    style={{ height: `${altoPct}%` }}
                    title={`${dia.fecha} · Ventas: S/ ${ing.toFixed(2)} | Ganancia: S/ ${gan.toFixed(2)}`}
                    className={`w-full max-w-[34px] rounded-t-xl transition-all ${
                      dia.etiquetaDia === 'Hoy' ? 'bg-[#3A6349]' : 'bg-[#8FB39B]'
                    }`}
                  />
                  <span
                    className={`text-[11px] mt-2 ${
                      dia.etiquetaDia === 'Hoy'
                        ? 'font-bold text-[#3A6349]'
                        : 'text-[#787166]'
                    }`}
                  >
                    {dia.etiquetaDia}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desglose por Medio de Pago y Cuentas por Cobrar */}
        <div className="lg:col-span-5 soft-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#2D2A26]">Ingresos por Medio de Pago</h3>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Banknote className="w-4 h-4 text-[#3A6349]" />
                <span className="text-xs font-semibold text-[#2D2A26]">Efectivo en Caja</span>
              </div>
              <span className="text-sm font-bold text-[#2D2A26]">
                S/ {Number(porMedioPago?.efectivo || 0).toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#6B46A8]" />
                <span className="text-xs font-semibold text-[#2D2A26]">Yape / Plin Verificado</span>
              </div>
              <span className="text-sm font-bold text-[#2D2A26]">
                S/ {Number(porMedioPago?.yapePlin || 0).toFixed(2)}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EFECE6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#B86B14]" />
                <span className="text-xs font-semibold text-[#2D2A26]">Ventas al Fiado</span>
              </div>
              <span className="text-sm font-bold text-[#2D2A26]">
                S/ {Number(porMedioPago?.fiado || 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF6E6] border border-[#F3D8A8] flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#7D500D]">Saldo Fiado por Cobrar</p>
              <p className="text-[11px] text-[#9A6619]">Deuda vigente en cartera de clientes</p>
            </div>
            <span className="text-base font-bold text-[#7D500D]">
              S/ {Number(pendientePorCobrarFiados || 0).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
import { ShieldCheck, ShieldX, Users, History } from 'lucide-react';

export default function AuditoriaFiadosView({ clientesFiado, auditoria }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cartera de Clientes Fiado */}
      <div className="lg:col-span-5 space-y-4">
        <div className="soft-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-[#3A6349]" />
            <h2 className="text-base font-bold text-[#2D2A26]">Cartera de Fiados Activos</h2>
          </div>

          <div className="space-y-3">
            {clientesFiado.map((c) => {
              const saldo = Number(c.saldoActual);
              const limite = Number(c.limiteCredito);
              const porcentaje = Math.min(100, Math.round((saldo / limite) * 100));
              const excedido = saldo > limite;

              return (
                <div
                  key={c.clienteId}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#ECE8E0] space-y-2"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-bold text-[#2D2A26]">{c.nombreCompleto}</p>
                      <p className="text-[11px] text-[#787166]">
                        WhatsApp: {c.telefonoWhatsapp} · Plazo máx: {c.plazoDias} días
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        excedido
                          ? 'bg-[#FBECEC] text-[#963A3A]'
                          : 'bg-[#EAF5EE] text-[#2D6240]'
                      }`}
                    >
                      S/ {saldo.toFixed(2)} / {limite.toFixed(2)}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-[#E6E0D6] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        excedido ? 'bg-[#C45B5B]' : 'bg-[#4E7E60]'
                      }`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bitácora Inmutable de Auditoría (RSoI-D-01) */}
      <div className="lg:col-span-7">
        <div className="soft-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#3A6349]" />
              <h2 className="text-base font-bold text-[#2D2A26]">
                Bitácora Inmutable de Eventos (RSoI-D-01)
              </h2>
            </div>
            <span className="text-[11px] px-3 py-1 rounded-full bg-[#F3EFE8] text-[#6E675C]">
              Protegida por Trigger SQL Server
            </span>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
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
    </div>
  );
}
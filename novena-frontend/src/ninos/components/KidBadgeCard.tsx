import { useMemo } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import type { Nino } from '../types/nino.interface';

interface KidBadgeCardProps {
  nino: Nino;
}

export function KidBadgeCard({ nino }: KidBadgeCardProps) {
  const nombreCompleto = useMemo(() => {
    return [
      nino.primerNombre,
      nino.segundoNombre,
      nino.primerApellido,
      nino.segundoApellido,
    ]
      .filter(Boolean)
      .join(' ')
      .trim();
  }, [nino]);

  const qrValue = useMemo(() => {
    return nino.qrCodeToken || nino.codigo || String(nino.id);
  }, [nino]);

  return (
    <div className="kid-badge-card relative bg-white border border-dashed border-gray-300 rounded-lg p-2 flex flex-col items-center justify-between text-center overflow-hidden shadow-xs select-none w-[105mm] h-[92mm] max-w-full box-border break-inside-avoid print:break-inside-avoid print:border-gray-400 print:shadow-none print:rounded-sm">
      {/* Encabezado */}
      <div className="w-full pb-1 border-b border-orange-100 relative flex items-center justify-center min-h-[34px] shrink-0">
        <img
          src="/SMA.png"
          alt="Parroquia Santa María de los Ángeles"
          className="absolute left-0 top-0 bottom-0 my-auto h-8 max-h-[32px] w-auto object-contain"
        />
        <div className="flex flex-col items-center justify-center text-center px-7">
          <span className="text-orange-600 font-black uppercase tracking-wide text-[9px] leading-tight">
            Novena del Niño Dios
          </span>
          <span className="text-[8px] text-gray-800 font-bold leading-tight mt-0.5">
            Parroquia Santa María de los Ángeles
          </span>
          <span className="text-[7px] text-gray-400 font-medium tracking-tight">
            Carnet Oficial de Asistencia
          </span>
        </div>
      </div>

      {/* QR */}
      <div className="flex-1 min-h-0 py-0.5 flex flex-col items-center justify-center">
        <div className="bg-white p-1 rounded-lg border border-orange-100 shadow-xs inline-block">
          <QRCodeCanvas
            value={qrValue}
            size={100}
            level="H"
            marginSize={1}
            className="rounded"
          />
        </div>

        {nino.codigo && (
          <div className="mt-0.5">
            <span className="inline-block px-2 py-px bg-orange-100 text-orange-950 text-[10px] font-black rounded-full border border-orange-200 tracking-wider font-mono">
              {nino.codigo}
            </span>
          </div>
        )}
      </div>

      {/* Información del niño */}
      <div className="w-full shrink-0 pb-0">
        <h3
          className="font-black text-gray-900 text-[11px] leading-tight line-clamp-2 uppercase tracking-tight"
          title={nombreCompleto}
        >
          {nombreCompleto || 'Sin nombre'}
        </h3>
        <p className="text-[9px] text-gray-600 mt-0.5 font-semibold">
          {nino.edad} {nino.edad === 1 ? 'año' : 'años'} •{' '}
          {nino.sexo === 'masculino' ? 'Niño' : 'Niña'}
        </p>

        <div className="mt-1 pt-0.5 border-t border-gray-100 flex items-center justify-between text-[6.5px] text-gray-400 leading-none">
          <span>Carnet Oficial de Asistencia</span>
          <span>Peregrinos de Esperanza</span>
        </div>
      </div>
    </div>
  );
}
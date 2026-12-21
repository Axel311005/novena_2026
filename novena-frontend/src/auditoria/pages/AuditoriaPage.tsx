import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FaClipboardList, FaSearch, FaSpinner } from 'react-icons/fa';
import { auditoriaApi } from '../api/auditoriaApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import { useTablePagination } from '@/shared/hooks/useTablePagination';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { PaginationControls } from '@/shared/components/PaginationControls';
import type { AuditoriaActor } from '../types/auditoria.interface';

type AuditoriaTab = 'ninos' | 'asistencias' | 'reimpresiones' | 'configuracion';

const formatManagua = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-NI', {
    timeZone: 'America/Managua',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const correo = (email?: string) => email?.trim() || '—';

function ActorCells({ row }: { row: AuditoriaActor }) {
  return (
    <>
      <TableCell>
        <p className="font-medium text-gray-900">{correo(row.createdByEmail)}</p>
        <p className="text-xs text-gray-500">{formatManagua(row.createdAt)}</p>
      </TableCell>
      <TableCell>
        <p className="font-medium text-gray-900">{correo(row.updatedByEmail)}</p>
        <p className="text-xs text-gray-500">{formatManagua(row.updatedAt)}</p>
      </TableCell>
    </>
  );
}

export default function AuditoriaPage() {
  const [tab, setTab] = useState<AuditoriaTab>('ninos');
  const pagination = useTablePagination(0);
  const [searchInput, setSearchInput] = useState(() => pagination.searchQuery);
  const debouncedSearch = useDebounce(searchInput, 500);

  useEffect(() => {
    if (debouncedSearch !== pagination.searchQuery) {
      pagination.setSearch(debouncedSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['auditoria', pagination.limit, pagination.offset, pagination.searchQuery],
    queryFn: () =>
      auditoriaApi.get({
        limit: pagination.limit,
        offset: pagination.offset,
        ...(pagination.searchQuery && { q: pagination.searchQuery }),
      }),
  });

  const lista =
    tab === 'asistencias'
      ? data?.asistencias
      : tab === 'reimpresiones'
        ? data?.reimpresiones
        : data?.ninos;
  const totalItems = lista?.total ?? 0;
  const controls = useTablePagination(totalItems);

  const cambiarTab = (next: AuditoriaTab) => {
    setTab(next);
    pagination.setPage(1);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FaClipboardList className="text-orange-500" />
          Auditoría
        </h1>
        <p className="text-gray-600 mt-1">
          Quién creó cada registro y quién lo modificó por última vez.
        </p>
      </div>

      <div className="flex border-b border-gray-200 gap-1 overflow-x-auto">
        {(
          [
            ['ninos', 'Niños'],
            ['asistencias', 'Asistencias'],
            ['reimpresiones', 'Reimpresiones'],
            ['configuracion', 'Configuración'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => cambiarTab(id)}
            className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold border-b-2 transition-colors ${
              tab === id
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab !== 'configuracion' && (
        <div className="relative max-w-md">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por nombre o código..."
            className="pl-9"
          />
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            {tab === 'ninos' && 'Niños'}
            {tab === 'asistencias' && 'Asistencias'}
            {tab === 'reimpresiones' && 'Reimpresiones de carnets'}
            {tab === 'configuracion' && 'Configuración de la novena'}
            {isFetching && tab !== 'configuracion' && (
              <FaSpinner className="w-4 h-4 animate-spin text-orange-500" />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-gray-500 py-8 text-center">Cargando...</p>
          ) : isError ? (
            <p className="text-sm text-red-600 py-8 text-center">
              No se pudo cargar la auditoría.
            </p>
          ) : tab === 'configuracion' ? (
            <ConfiguracionPanel config={data?.configuracion ?? null} />
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {tab === 'ninos' &&
                  (data?.ninos.data.length ? (
                    data.ninos.data.map((nino) => (
                      <RegistroCard
                        key={nino.id}
                        codigo={nino.codigo}
                        nombre={nino.nombre}
                        detalle={`${nino.edad} años`}
                        row={nino}
                      />
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-8 text-sm">
                      No hay registros con esa búsqueda.
                    </p>
                  ))}
                {tab === 'asistencias' &&
                  (data?.asistencias.data.length ? (
                    data.asistencias.data.map((asistencia) => (
                      <RegistroCard
                        key={asistencia.id}
                        codigo={asistencia.codigo}
                        nombre={asistencia.nombre}
                        row={asistencia}
                      />
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-8 text-sm">
                      No hay registros con esa búsqueda.
                    </p>
                  ))}
                {tab === 'reimpresiones' &&
                  (data?.reimpresiones?.data.length ? (
                    data.reimpresiones?.data.map((reimpresion) => (
                      <article key={reimpresion.id} className="rounded-xl border border-gray-200 p-4 space-y-3">
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 text-xs font-bold font-mono bg-orange-50 text-orange-700 border border-orange-200 rounded">
                            {reimpresion.codigo || 'Sin código'}
                          </span>
                          <p className="mt-1 font-semibold text-gray-900 leading-snug break-words">{reimpresion.nombre}</p>
                        </div>
                        <div className="grid gap-2 text-sm">
                          <div>
                            <p className="text-xs text-gray-500">Pidió</p>
                            <p className="font-medium text-gray-900 break-all">{correo(reimpresion.solicitadaPorEmail)}</p>
                            <p className="text-xs text-gray-500">{formatManagua(reimpresion.solicitadaAt)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Imprimió</p>
                            <p className="font-medium text-gray-900 break-all">{correo(reimpresion.impresaPorEmail)}</p>
                            <p className="text-xs text-gray-500">{formatManagua(reimpresion.impresaAt)}</p>
                          </div>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-8 text-sm">
                      No hay registros con esa búsqueda.
                    </p>
                  ))}
              </div>
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Nombre</TableHead>
                      {tab === 'ninos' && <TableHead>Edad</TableHead>}
                      {tab === 'reimpresiones' ? (
                        <>
                          <TableHead>Pidió</TableHead>
                          <TableHead>Imprimió</TableHead>
                        </>
                      ) : (
                        <>
                          <TableHead>Creado por</TableHead>
                          <TableHead>Última modificación</TableHead>
                        </>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tab === 'ninos' &&
                      (data?.ninos.data.length ? (
                        data.ninos.data.map((nino) => (
                          <TableRow key={nino.id}>
                            <TableCell className="font-mono text-sm">
                              {nino.codigo || '—'}
                            </TableCell>
                            <TableCell className="font-medium">{nino.nombre}</TableCell>
                            <TableCell>{nino.edad}</TableCell>
                            <ActorCells row={nino} />
                          </TableRow>
                        ))
                      ) : (
                        <Vacio colSpan={5} />
                      ))}
                    {tab === 'asistencias' &&
                      (data?.asistencias.data.length ? (
                        data.asistencias.data.map((asistencia) => (
                          <TableRow key={asistencia.id}>
                            <TableCell className="font-mono text-sm">
                              {asistencia.codigo || '—'}
                            </TableCell>
                            <TableCell className="font-medium">{asistencia.nombre}</TableCell>
                            <ActorCells row={asistencia} />
                          </TableRow>
                        ))
                      ) : (
                        <Vacio colSpan={4} />
                      ))}
                    {tab === 'reimpresiones' &&
                      (data?.reimpresiones?.data.length ? (
                        data.reimpresiones?.data.map((reimpresion) => (
                          <TableRow key={reimpresion.id}>
                            <TableCell className="font-mono text-sm">
                              {reimpresion.codigo || '—'}
                            </TableCell>
                            <TableCell className="font-medium">{reimpresion.nombre}</TableCell>
                            <TableCell>
                              <p className="font-medium text-gray-900">{correo(reimpresion.solicitadaPorEmail)}</p>
                              <p className="text-xs text-gray-500">{formatManagua(reimpresion.solicitadaAt)}</p>
                            </TableCell>
                            <TableCell>
                              <p className="font-medium text-gray-900">{correo(reimpresion.impresaPorEmail)}</p>
                              <p className="text-xs text-gray-500">{formatManagua(reimpresion.impresaAt)}</p>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <Vacio colSpan={4} />
                      ))}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-4">
                <PaginationControls
                  currentPage={controls.page}
                  totalPages={controls.totalPages}
                  itemsPerPage={controls.limit}
                  totalItems={totalItems}
                  onPageChange={controls.setPage}
                  onLimitChange={controls.setLimit}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RegistroCard({
  codigo,
  nombre,
  detalle,
  row,
}: {
  codigo: string | null;
  nombre: string;
  detalle?: string;
  row: AuditoriaActor;
}) {
  return (
    <article className="rounded-xl border border-gray-200 p-4 space-y-3">
      <div className="min-w-0">
        <span className="inline-block px-2 py-0.5 text-xs font-bold font-mono bg-orange-50 text-orange-700 border border-orange-200 rounded">
          {codigo || 'Sin código'}
        </span>
        <p className="mt-1 font-semibold text-gray-900 leading-snug break-words">{nombre}</p>
        {detalle ? <p className="text-sm text-gray-600 mt-0.5">{detalle}</p> : null}
      </div>
      <div className="grid gap-2 text-sm">
        <div>
          <p className="text-xs text-gray-500">Creado por</p>
          <p className="font-medium text-gray-900 break-all">{correo(row.createdByEmail)}</p>
          <p className="text-xs text-gray-500">{formatManagua(row.createdAt)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Última modificación</p>
          <p className="font-medium text-gray-900 break-all">{correo(row.updatedByEmail)}</p>
          <p className="text-xs text-gray-500">{formatManagua(row.updatedAt)}</p>
        </div>
      </div>
    </article>
  );
}

function Vacio({ colSpan }: { colSpan: number }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="text-center text-gray-500 py-8">
        No hay registros con esa búsqueda.
      </TableCell>
    </TableRow>
  );
}

function ConfiguracionPanel({
  config,
}: {
  config: {
    diaActivo: number;
    estaActiva: boolean;
    nombreNovena: string;
    anio: number;
    updatedByEmail: string;
    createdAt: string;
    updatedAt: string;
  } | null;
}) {
  if (!config) {
    return <p className="text-sm text-gray-500 py-8 text-center">Aún no hay configuración.</p>;
  }

  return (
    <dl className="grid sm:grid-cols-2 gap-4 text-sm">
      <div>
        <dt className="text-gray-500">Novena</dt>
        <dd className="font-medium text-gray-900">
          {config.nombreNovena} {config.anio}
        </dd>
      </div>
      <div>
        <dt className="text-gray-500">Estado</dt>
        <dd className="font-medium text-gray-900">
          {config.estaActiva ? 'Activa' : 'Inactiva'} · Día {config.diaActivo}
        </dd>
      </div>
      <div>
        <dt className="text-gray-500">Creada</dt>
        <dd className="font-medium text-gray-900">{formatManagua(config.createdAt)}</dd>
      </div>
      <div>
        <dt className="text-gray-500">Último cambio</dt>
        <dd className="font-medium text-gray-900">{correo(config.updatedByEmail)}</dd>
        <dd className="text-xs text-gray-500">{formatManagua(config.updatedAt)}</dd>
      </div>
    </dl>
  );
}

import { useState, useMemo, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FaPrint,
  FaSearch,
  FaCheckSquare,
  FaSquare,
  FaUsers,
  FaFileAlt,
  FaStar,
  FaSpinner,
  FaUndo,
  FaRedo,
  FaHistory,
} from 'react-icons/fa';
import { toast } from 'sonner';
import { ninoApi } from '../api/ninoApi';
import { KidBadgeCard } from '../components/KidBadgeCard';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { CarnetReimpresionHistorial, Nino } from '../types/nino.interface';
import {
  CARNETS_PER_SHEET,
  CARNET_PRINT_STYLES,
  chunkCarnetsPages,
} from '../constants/carnetPrint';
import { CarnetPrintConfirmDialog } from '../components/CarnetPrintConfirmDialog';

type CarnetTab = 'nuevos' | 'todos' | 'reimpresiones';

const nombreDe = (nino: Nino) =>
  `${nino.primerNombre || ''} ${nino.segundoNombre || ''} ${nino.primerApellido || ''} ${nino.segundoApellido || ''}`.trim();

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

const apiMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(message)) return message[0] || fallback;
  return message || fallback;
};

export default function PrintCarnetsPage() {
  const [activeTab, setActiveTab] = useState<CarnetTab>('nuevos');
  const [searchTerm, setSearchTerm] = useState('');
  const [reprintSearch, setReprintSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [pendingPrintIds, setPendingPrintIds] = useState<number[] | null>(null);
  const queryClient = useQueryClient();

  const { data: kids = [], isLoading, isFetching } = useQuery<Nino[]>({
    queryKey: ['admin-kids-carnets', activeTab],
    queryFn: () =>
      ninoApi.getCarnets({
        soloNuevos: activeTab === 'nuevos',
      }),
    enabled: activeTab !== 'reimpresiones',
    staleTime: 1000 * 30,
  });

  const { data: printedKids = [] } = useQuery<Nino[]>({
    queryKey: ['admin-kids-carnets', 'todos'],
    queryFn: () => ninoApi.getCarnets({ soloNuevos: false }),
    enabled: activeTab === 'nuevos' && reprintSearch.trim().length >= 2,
    staleTime: 1000 * 30,
  });

  const { data: historial = [], isLoading: loadingHistorial } = useQuery<CarnetReimpresionHistorial[]>({
    queryKey: ['admin-carnet-reimpresiones'],
    queryFn: () => ninoApi.getReimpresiones(),
    enabled: activeTab === 'reimpresiones',
  });

  const filteredKids = useMemo(() => {
    if (!searchTerm.trim()) return kids;
    const term = searchTerm.toLowerCase();
    return kids.filter((k) => {
      const nombre = nombreDe(k).toLowerCase();
      const codigo = (k.codigo || '').toLowerCase();
      return nombre.includes(term) || codigo.includes(term);
    });
  }, [kids, searchTerm]);

  const reprintCandidates = useMemo(() => {
    const term = reprintSearch.trim().toLowerCase();
    if (term.length < 2) return [];
    return printedKids
      .filter((k) => k.carnetImpreso && !k.reimpresion)
      .filter((k) => nombreDe(k).toLowerCase().includes(term) || (k.codigo || '').toLowerCase().includes(term))
      .slice(0, 6);
  }, [printedKids, reprintSearch]);

  const filteredHistorial = useMemo(() => {
    if (!searchTerm.trim()) return historial;
    const term = searchTerm.toLowerCase();
    return historial.filter(
      (row) => row.nombre.toLowerCase().includes(term) || (row.codigo || '').toLowerCase().includes(term),
    );
  }, [historial, searchTerm]);

  useEffect(() => {
    if (activeTab === 'reimpresiones') return;
    if (kids && kids.length > 0) {
      setSelectedIds(new Set(kids.map((k) => k.id)));
    } else {
      setSelectedIds(new Set());
    }
  }, [kids, activeTab]);

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredKids.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredKids.map((k) => k.id)));
    }
  };

  const toggleKid = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const selectedKidsList = useMemo(() => {
    return filteredKids.filter((k) => selectedIds.has(k.id));
  }, [filteredKids, selectedIds]);

  const allPagesOfKids = useMemo(
    () => chunkCarnetsPages(filteredKids),
    [filteredKids],
  );

  const printPagesOfKids = useMemo(
    () => chunkCarnetsPages(selectedKidsList),
    [selectedKidsList],
  );

  const reprintSelectedCount = selectedKidsList.filter((kid) => kid.reimpresion).length;
  const freeSlots =
    selectedKidsList.length === 0
      ? 0
      : (CARNETS_PER_SHEET - (selectedKidsList.length % CARNETS_PER_SHEET)) % CARNETS_PER_SHEET;

  const invalidateCarnets = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-kids-carnets'] });
    queryClient.invalidateQueries({ queryKey: ['admin-carnet-reimpresiones'] });
    queryClient.invalidateQueries({ queryKey: ['auditoria'] });
  };

  const markMutation = useMutation({
    mutationFn: ({ ids, impreso }: { ids: number[]; impreso: boolean }) =>
      ninoApi.setCarnetsImpresos(ids, impreso),
    onSuccess: (_data, variables) => {
      invalidateCarnets();
      toast.success(
        variables.impreso
          ? 'Impresión registrada'
          : 'Se quitó la marca de impreso',
      );
    },
    onError: () => {
      toast.error('No se pudo actualizar la marca de impresión');
    },
  });

  const queueMutation = useMutation({
    mutationFn: (kidId: number) => ninoApi.solicitarReimpresion(kidId),
    onSuccess: () => {
      invalidateCarnets();
      setReprintSearch('');
      toast.success('Carnet agregado a la cola de reimpresión');
    },
    onError: (error) => {
      toast.error(apiMessage(error, 'No se pudo agregar la reimpresión'));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => ninoApi.cancelarReimpresion(id),
    onSuccess: () => {
      invalidateCarnets();
      toast.success('Se quitó de la cola de reimpresión');
    },
    onError: (error) => {
      toast.error(apiMessage(error, 'No se pudo quitar la reimpresión'));
    },
  });

  const handlePrint = () => {
    const ids = selectedKidsList.map((kid) => kid.id);
    if (ids.length === 0) return;
    window.print();
    setPendingPrintIds(ids);
  };

  const confirmPrinted = () => {
    if (!pendingPrintIds?.length) return;
    markMutation.mutate({ ids: pendingPrintIds, impreso: true });
    setPendingPrintIds(null);
  };

  const handleMarkPrinted = () => {
    const ids = selectedKidsList.map((kid) => kid.id);
    if (ids.length === 0) return;
    markMutation.mutate({ ids, impreso: true });
  };

  const handleUnmark = (id: number) => {
    markMutation.mutate({ ids: [id], impreso: false });
  };

  const changeTab = (tab: CarnetTab) => {
    setActiveTab(tab);
    setSearchTerm('');
    setReprintSearch('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Impresión de Carnets QR
          </h1>
          <p className="text-gray-600 mt-1">
            Pendientes con 1 asistencia, registrados hoy, o reimpresiones en cola. 6 carnets por hoja.
          </p>
        </div>

        {activeTab !== 'reimpresiones' && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs text-gray-700 bg-orange-50/80 px-3.5 py-2 rounded-xl border border-orange-200">
              <FaFileAlt className="w-3.5 h-3.5 text-orange-500" />
              <span>
                <strong className="text-orange-600">{selectedKidsList.length}</strong> seleccionados •{' '}
                <strong className="text-gray-900">{printPagesOfKids.length}</strong> {printPagesOfKids.length === 1 ? 'hoja' : 'hojas'}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleMarkPrinted}
              disabled={selectedKidsList.length === 0 || markMutation.isPending}
              className="h-10"
            >
              Marcar como ya impresos
            </Button>
            <Button
              onClick={handlePrint}
              disabled={selectedKidsList.length === 0 || markMutation.isPending}
              className="bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-sm flex items-center gap-2 h-10 px-5"
            >
              <FaPrint className="w-4 h-4" />
              <span>Imprimir Carnets ({selectedKidsList.length})</span>
            </Button>
          </div>
        )}
      </div>

      <Card className="border-orange-100 shadow-sm print:hidden">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 bg-gray-100/80 p-1 rounded-xl border border-gray-200 overflow-x-auto">
              <button
                onClick={() => changeTab('nuevos')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  activeTab === 'nuevos'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                <FaStar className="w-3.5 h-3.5" />
                <span>Pendientes de imprimir</span>
              </button>
              <button
                onClick={() => changeTab('todos')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  activeTab === 'todos'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                <FaUsers className="w-3.5 h-3.5" />
                <span>Todos los Niños</span>
              </button>
              <button
                onClick={() => changeTab('reimpresiones')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  activeTab === 'reimpresiones'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                <FaHistory className="w-3.5 h-3.5" />
                <span>Reimpresiones</span>
              </button>
            </div>

            <div className="relative flex-1 max-w-sm">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <Input
                type="text"
                placeholder="Buscar por nombre o código..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10 text-xs bg-white border-orange-200 rounded-xl focus:border-orange-500"
              />
            </div>
          </div>

          {activeTab === 'nuevos' && (
            <div className="space-y-2">
              <div className="relative max-w-md">
                <FaRedo className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Agregar reimpresión: nombre o código de un carnet ya impreso"
                  value={reprintSearch}
                  onChange={(e) => setReprintSearch(e.target.value)}
                  className="pl-9 h-10 text-xs bg-white border-orange-200 rounded-xl focus:border-orange-500"
                />
              </div>
              {reprintCandidates.length > 0 && (
                <div className="rounded-xl border border-orange-100 divide-y divide-orange-50">
                  {reprintCandidates.map((nino) => (
                    <div key={nino.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{nombreDe(nino) || 'Sin nombre'}</p>
                        <p className="text-xs text-gray-500 font-mono">{nino.codigo || 'Sin código'}</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 text-xs"
                        disabled={queueMutation.isPending}
                        onClick={() => queueMutation.mutate(nino.id)}
                      >
                        Agregar a la cola
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              {freeSlots > 0 && (
                <p className="text-xs text-orange-700">
                  En la última hoja quedan {freeSlots} {freeSlots === 1 ? 'espacio' : 'espacios'}. Puedes completarlos con reimpresiones.
                </p>
              )}
            </div>
          )}

          {activeTab !== 'reimpresiones' && (
            <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-600">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-2 font-semibold text-orange-600 hover:text-orange-700 transition-colors"
              >
                {selectedIds.size === filteredKids.length && filteredKids.length > 0 ? (
                  <FaCheckSquare className="w-4 h-4 text-orange-500" />
                ) : (
                  <FaSquare className="w-4 h-4 text-gray-400" />
                )}
                <span>
                  {selectedIds.size === filteredKids.length && filteredKids.length > 0
                    ? 'Deseleccionar todos'
                    : 'Seleccionar todos los mostrados'}
                </span>
              </button>
              <span className="text-gray-400">
                Mostrando {filteredKids.length} niños • Haz clic en un carnet para seleccionarlo o excluirlo
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="print:hidden space-y-6">
        {activeTab === 'reimpresiones' ? (
          loadingHistorial ? (
            <Card className="border-dashed border-2 border-orange-200 p-12 flex flex-col items-center justify-center text-gray-400 gap-3">
              <FaSpinner className="w-8 h-8 text-orange-500 animate-spin" />
              <p className="text-sm font-medium">Cargando reimpresiones...</p>
            </Card>
          ) : filteredHistorial.length === 0 ? (
            <Card className="p-12 text-center">
              <h3 className="font-bold text-gray-800 text-lg">Aún no hay reimpresiones</h3>
              <p className="text-xs text-gray-500 mt-1">
                Cuando se imprima un carnet de la cola, aquí quedará el niño, quién lo pidió y quién lo imprimió.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredHistorial.map((row) => (
                <Card key={row.id} className="border border-gray-200">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-900">{row.nombre}</p>
                      <p className="text-xs font-mono text-gray-500">{row.codigo || 'Sin código'}</p>
                    </div>
                    <div className="text-xs text-gray-600 sm:text-right">
                      <p>Pidió: {row.solicitadaPorEmail || '—'} · {formatManagua(row.solicitadaAt)}</p>
                      <p>Imprimió: {row.impresaPorEmail || '—'} · {formatManagua(row.impresaAt)}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        ) : isLoading || isFetching ? (
          <Card className="border-dashed border-2 border-orange-200 p-12 flex flex-col items-center justify-center text-gray-400 gap-3">
            <FaSpinner className="w-8 h-8 text-orange-500 animate-spin" />
            <p className="text-sm font-medium">Cargando carnets para impresión...</p>
          </Card>
        ) : filteredKids.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-3">
              <FaUsers className="w-8 h-8 text-orange-500" />
            </div>
            <h3 className="font-bold text-gray-800 text-lg">
              {activeTab === 'nuevos'
                ? 'No hay carnets pendientes de imprimir'
                : 'No se encontraron niños'}
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              {activeTab === 'nuevos'
                ? 'Aquí aparecen los pendientes y las reimpresiones en cola. Busca un carnet ya impreso para agregarlo y completar la hoja.'
                : 'Intenta con otro término de búsqueda.'}
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {allPagesOfKids.map((pageKids, pageIndex) => (
              <Card key={pageIndex} className="border border-gray-200 shadow-sm overflow-hidden">
                <div className="bg-gray-50 px-5 py-3 border-b border-gray-200 flex items-center justify-between text-xs text-gray-600">
                  <span className="font-bold text-gray-800 flex items-center gap-2">
                    <FaFileAlt className="w-3.5 h-3.5 text-orange-500" />
                    Página {pageIndex + 1} de {allPagesOfKids.length}
                  </span>
                  <span className="text-gray-400">
                    {pageKids.length} {pageKids.length === 1 ? 'carnet' : 'carnets'} en esta hoja (máx. {CARNETS_PER_SHEET})
                  </span>
                </div>

                <CardContent className="p-6 bg-gray-50/40">
                  <div className="grid grid-cols-2 gap-3 justify-items-center max-w-[220mm] mx-auto">
                    {pageKids.map((nino) => {
                      const isSelected = selectedIds.has(nino.id);
                      return (
                        <div
                          key={nino.id}
                          onClick={() => toggleKid(nino.id)}
                          className={`relative cursor-pointer transition-all duration-150 rounded-2xl p-1.5 ${
                            isSelected
                              ? 'ring-2 ring-orange-500 bg-orange-50/40 shadow-sm'
                              : 'opacity-40 grayscale hover:opacity-75'
                          }`}
                        >
                          <div className="absolute top-3 left-3 z-20">
                            <span
                              className={`inline-flex px-2 py-0.5 text-[10px] font-bold rounded-full ${
                                nino.reimpresion
                                  ? 'bg-blue-100 text-blue-800'
                                  : nino.carnetImpreso
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {nino.reimpresion ? 'Reimpresión' : nino.carnetImpreso ? 'Impreso' : 'Pendiente'}
                            </span>
                          </div>
                          <div className="absolute top-3 right-3 z-20 bg-white rounded-md shadow-xs p-0.5">
                            {isSelected ? (
                              <FaCheckSquare className="w-4 h-4 text-orange-500" />
                            ) : (
                              <FaSquare className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                          {nino.reimpresion && nino.reimpresionId ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                cancelMutation.mutate(nino.reimpresionId as number);
                              }}
                              className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-gray-700 shadow-xs border border-gray-200"
                            >
                              <FaUndo className="w-3 h-3" />
                              Quitar de la cola
                            </button>
                          ) : nino.carnetImpreso ? (
                            <div className="absolute bottom-3 left-3 z-20 flex flex-col gap-1">
                              {activeTab === 'todos' && (
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    queueMutation.mutate(nino.id);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-blue-700 shadow-xs border border-blue-200"
                                >
                                  <FaRedo className="w-3 h-3" />
                                  Pedir reimpresión
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleUnmark(nino.id);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-gray-700 shadow-xs border border-gray-200"
                              >
                                <FaUndo className="w-3 h-3" />
                                Quitar marca
                              </button>
                            </div>
                          ) : null}
                          <KidBadgeCard nino={nino} />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {activeTab !== 'reimpresiones' && (
        <div id="printable-carnets-container" className="hidden print:block">
          <style
            dangerouslySetInnerHTML={{
              __html: CARNET_PRINT_STYLES,
            }}
          />

          {printPagesOfKids.map((pageKids, pageIndex) => (
            <div key={`print-page-${pageIndex}`} className="print-sheet-page">
              {pageKids.map((nino) => (
                <KidBadgeCard
                  key={`print-${nino.id}`}
                  nino={nino}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      <CarnetPrintConfirmDialog
        open={pendingPrintIds !== null}
        count={pendingPrintIds?.length ?? 0}
        reprintCount={reprintSelectedCount}
        onConfirm={confirmPrinted}
        onCancel={() => setPendingPrintIds(null)}
      />
    </div>
  );
}

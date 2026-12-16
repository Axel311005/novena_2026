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
} from 'react-icons/fa';
import { toast } from 'sonner';
import { ninoApi } from '../api/ninoApi';
import { KidBadgeCard } from '../components/KidBadgeCard';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { Nino } from '../types/nino.interface';
import {
  CARNETS_PER_SHEET,
  CARNET_PRINT_STYLES,
  chunkCarnetsPages,
} from '../constants/carnetPrint';
import { CarnetPrintConfirmDialog } from '../components/CarnetPrintConfirmDialog';

export default function PrintCarnetsPage() {
  const [activeTab, setActiveTab] = useState<'nuevos' | 'todos'>('nuevos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [pendingPrintIds, setPendingPrintIds] = useState<number[] | null>(null);
  const queryClient = useQueryClient();

  // Consulta de niños para carnets (solo admin)
  const { data: kids = [], isLoading, isFetching } = useQuery<Nino[]>({
    queryKey: ['admin-kids-carnets', activeTab],
    queryFn: () =>
      ninoApi.getCarnets({
        soloNuevos: activeTab === 'nuevos',
      }),
    staleTime: 1000 * 30, // 30s
  });

  // Filtrado por búsqueda
  const filteredKids = useMemo(() => {
    if (!searchTerm.trim()) return kids;
    const term = searchTerm.toLowerCase();
    return kids.filter((k) => {
      const nombre = `${k.primerNombre || ''} ${k.segundoNombre || ''} ${k.primerApellido || ''} ${k.segundoApellido || ''}`.toLowerCase();
      const codigo = (k.codigo || '').toLowerCase();
      return nombre.includes(term) || codigo.includes(term);
    });
  }, [kids, searchTerm]);

  // Sincronizar selección con los niños cargados al cambiar pestaña o datos
  useEffect(() => {
    if (kids && kids.length > 0) {
      setSelectedIds(new Set(kids.map((k) => k.id)));
    } else {
      setSelectedIds(new Set());
    }
  }, [kids]);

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

  const markMutation = useMutation({
    mutationFn: ({ ids, impreso }: { ids: number[]; impreso: boolean }) =>
      ninoApi.setCarnetsImpresos(ids, impreso),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-kids-carnets'] });
      toast.success(
        variables.impreso
          ? 'Carnets marcados como impresos'
          : 'Se quitó la marca de impreso',
      );
    },
    onError: () => {
      toast.error('No se pudo actualizar la marca de impresión');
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

  return (
    <div className="space-y-6">
      {/* Header Principal de la Sección */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Impresión de Carnets QR
          </h1>
          <p className="text-gray-600 mt-1">
            Pendientes con 1 asistencia, 6 carnets por hoja. Los ya impresos no vuelven a salir.
          </p>
        </div>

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
      </div>

      {/* Barra de Filtros y Control */}
      <Card className="border-orange-100 shadow-sm print:hidden">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Pestañas de Filtro */}
            <div className="flex items-center gap-2 bg-gray-100/80 p-1 rounded-xl border border-gray-200">
              <button
                onClick={() => {
                  setActiveTab('nuevos');
                  setSearchTerm('');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'nuevos'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                <FaStar className="w-3.5 h-3.5" />
                <span>Pendientes de imprimir</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('todos');
                  setSearchTerm('');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'todos'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-orange-600'
                }`}
              >
                <FaUsers className="w-3.5 h-3.5" />
                <span>Todos los Niños</span>
              </button>
            </div>

            {/* Buscador */}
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

          {/* Subheader de selección */}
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
        </CardContent>
      </Card>

      {/* Contenedor en Pantalla */}
      <div className="print:hidden space-y-6">
        {isLoading || isFetching ? (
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
                ? 'Aquí aparecen los niños con una sola asistencia cuyo carnet aún no se imprimió. Si ya se imprimió, no vuelve a salir aunque no haya llegado al día siguiente.'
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
                                nino.carnetImpreso
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {nino.carnetImpreso ? 'Impreso' : 'Pendiente'}
                            </span>
                          </div>
                          <div className="absolute top-3 right-3 z-20 bg-white rounded-md shadow-xs p-0.5">
                            {isSelected ? (
                              <FaCheckSquare className="w-4 h-4 text-orange-500" />
                            ) : (
                              <FaSquare className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                          {nino.carnetImpreso ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleUnmark(nino.id);
                              }}
                              className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-gray-700 shadow-xs border border-gray-200"
                            >
                              <FaUndo className="w-3 h-3" />
                              Quitar marca
                            </button>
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

      {/* Contenedor Oculto exclusivamente para Impresión (@media print) */}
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

      <CarnetPrintConfirmDialog
        open={pendingPrintIds !== null}
        count={pendingPrintIds?.length ?? 0}
        onConfirm={confirmPrinted}
        onCancel={() => setPendingPrintIds(null)}
      />
    </div>
  );
}

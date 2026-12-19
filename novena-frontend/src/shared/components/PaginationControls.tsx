import { Button } from '@/shared/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import {
  FaChevronLeft,
  FaChevronRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
} from 'react-icons/fa';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  limitOptions?: number[];
}

export function PaginationControls({
  currentPage,
  itemsPerPage,
  totalItems,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 30, 50, 100],
}: PaginationControlsProps) {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Calcular totalPages correctamente
  const calculatedTotalPages = Math.max(
    1,
    Math.ceil(totalItems / itemsPerPage)
  );

  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < calculatedTotalPages;

  return (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-3 bg-gray-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 border-t border-gray-200">
      <div className="text-center text-sm text-gray-600 sm:text-left">
        Mostrando{' '}
        <span className="font-semibold text-gray-900">{startItem}</span> a{' '}
        <span className="font-semibold text-gray-900">{endItem}</span> de{' '}
        <span className="font-semibold text-gray-900">{totalItems}</span>{' '}
        registros
      </div>

      <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <span className="text-sm text-gray-600">Mostrar</span>
          <Select
            value={String(itemsPerPage)}
            onValueChange={(value) => onLimitChange(parseInt(value, 10))}
          >
            <SelectTrigger className="h-9 w-20 bg-white border-2 border-gray-300 text-gray-900 hover:border-orange-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white border-2 border-gray-200 shadow-xl">
              {limitOptions.map((option) => (
                <SelectItem
                  key={option}
                  value={String(option)}
                  className="hover:bg-orange-50 focus:bg-orange-50 cursor-pointer text-gray-900"
                >
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid w-full min-w-0 grid-cols-[2rem_2rem_minmax(0,1fr)_2rem_2rem] items-center gap-1 sm:flex sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={!canGoPrevious}
            className="h-9 w-8 px-0 border-2 disabled:opacity-50"
            aria-label="Primera página"
          >
            <FaAngleDoubleLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={!canGoPrevious}
            className="h-9 w-8 px-0 border-2 disabled:opacity-50"
            aria-label="Página anterior"
          >
            <FaChevronLeft className="h-3.5 w-3.5" />
          </Button>

          <div className="truncate px-1 py-1.5 text-center text-sm font-medium text-gray-700 bg-white border-2 border-gray-300 rounded-md sm:min-w-[4.5rem] sm:px-3">
            {currentPage} / {calculatedTotalPages}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={!canGoNext}
            className="h-9 w-8 px-0 border-2 disabled:opacity-50"
            aria-label="Página siguiente"
          >
            <FaChevronRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(calculatedTotalPages)}
            disabled={!canGoNext}
            className="h-9 w-8 px-0 border-2 disabled:opacity-50"
            aria-label="Última página"
          >
            <FaAngleDoubleRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

import { FaPrint } from 'react-icons/fa';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';

interface CarnetPrintConfirmDialogProps {
  count: number;
  reprintCount?: number;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function CarnetPrintConfirmDialog({
  count,
  reprintCount = 0,
  open,
  onConfirm,
  onCancel,
}: CarnetPrintConfirmDialogProps) {
  const title =
    count === 1
      ? '¿El carnet se imprimió bien?'
      : `¿Los ${count} carnets se imprimieron bien?`;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FaPrint className="w-4 h-4 text-orange-500" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          Si salió bien, los pendientes se marcan como impresos y las reimpresiones quedan en el historial.
          Si cancelaste la impresión, elige No.
          {reprintCount > 0
            ? ` Esta hoja incluye ${reprintCount} ${reprintCount === 1 ? 'reimpresión' : 'reimpresiones'}.`
            : ''}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            No, no marcar
          </Button>
          <Button
            type="button"
            className="bg-orange-500 hover:bg-orange-600 text-white"
            onClick={onConfirm}
          >
            Sí, marcar como impresos
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
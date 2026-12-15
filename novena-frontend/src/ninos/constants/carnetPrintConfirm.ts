export function askIfCarnetsPrinted(count: number): boolean {
  if (count <= 0) return false;
  const message =
    count === 1
      ? '¿El carnet se imprimió bien?\n\nSi confirmas, quedará marcado como impreso y no volverá a salir en pendientes.'
      : `¿Los ${count} carnets se imprimieron bien?\n\nSi confirmas, quedarán marcados como impresos y no volverán a salir en pendientes.`;
  return window.confirm(message);
}
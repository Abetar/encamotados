export function swipeAction(dx: number, dy: number, status: 'OPEN' | 'DONE', width: number): 'OPEN' | 'DONE' | null {
  if (Math.abs(dx) < Math.max(56, Math.min(88, width * .24)) || Math.abs(dx) < Math.abs(dy) * 1.4) return null;
  return status === 'OPEN' && dx > 0 ? 'DONE' : status === 'DONE' && dx < 0 ? 'OPEN' : null;
}

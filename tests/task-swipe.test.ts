import { expect, it } from 'vitest';
import { swipeAction } from '../src/lib/task-swipe';
it('completa a derecha y reabre a izquierda', () => { expect(swipeAction(100, 5, 'OPEN', 390)).toBe('DONE'); expect(swipeAction(-100, 5, 'DONE', 390)).toBe('OPEN'); });
it('no hace nada con dirección contraria, scroll vertical o arrastre corto', () => { expect(swipeAction(-100, 0, 'OPEN', 390)).toBeNull(); expect(swipeAction(100, 0, 'DONE', 390)).toBeNull(); expect(swipeAction(80, 100, 'OPEN', 390)).toBeNull(); expect(swipeAction(20, 0, 'OPEN', 390)).toBeNull(); });
it('umbral adapta tamaño de tarjeta sin activarse por un toque', () => { expect(swipeAction(60, 0, 'OPEN', 230)).toBe('DONE'); expect(swipeAction(0, 0, 'OPEN', 390)).toBeNull(); });

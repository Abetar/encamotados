import { afterEach, expect, it, vi } from 'vitest';
import { preparePushTest } from '../src/lib/push-client';
afterEach(() => vi.useRealTimers());
class Worker extends EventTarget { state = 'installing'; postMessage = vi.fn(); next(state: string) { this.state = state; this.dispatchEvent(new Event('statechange')); } }
const registration = (worker: Worker | null) => ({ update: vi.fn().mockResolvedValue(undefined), installing: worker, waiting: null, active: {} }) as unknown as ServiceWorkerRegistration;
it('espera instalación y activación antes de enviar la primera prueba', async () => {
 const worker = new Worker(), ready = vi.fn(); const result = preparePushTest(registration(worker)).then(ready);
 await Promise.resolve(); expect(ready).not.toHaveBeenCalled(); worker.next('installed'); expect(worker.postMessage).toHaveBeenCalledWith({ type: 'ACTIVATE_UPDATE' });
 expect(ready).not.toHaveBeenCalled(); worker.next('activated'); await result; expect(ready).toHaveBeenCalledOnce();
});
it('activa también el worker en espera', async () => {
 const worker = new Worker(); worker.state = 'installed'; const reg = registration(null); Object.assign(reg, { waiting: worker });
 const result = preparePushTest(reg); await Promise.resolve(); expect(worker.postMessage).toHaveBeenCalledOnce(); worker.next('activated'); await result;
});
it('no espera si ya está actualizado', async () => { await expect(preparePushTest(registration(null))).resolves.toBeUndefined(); });
it('libera espera cuando falla o vence, sin dejar promesa pendiente', async () => {
 vi.useFakeTimers(); const worker = new Worker(); const result = preparePushTest(registration(worker)); const assertion = expect(result).rejects.toThrow('tardó demasiado'); await vi.advanceTimersByTimeAsync(10_000); await assertion;
});

import { describe, expect, it } from 'vitest';
import { recommendPriority } from '../src/lib/interpretation/priority';
import { interpretTask } from '../src/lib/interpretation';
import { capturePayload } from '../src/lib/capture';
import { runCapture } from '../src/lib/capture-engine';
import { resolveTaskCreation } from '../src/lib/task-creation';
const timezone = 'America/Mexico_City';
describe('prioridad financiera sugerida', () => {
  it.each(['Cobrar a Carlos','Cobrarle a Ana mañana','Enviar la factura','Facturarle al cliente','Revisar facturación','Preparar cobros','Algo urgente'])('sugiere alta: %s', title => expect(recommendPriority(title)).toBe('HIGH'));
  it.each(['Comprar café','Fabricar una mesa','No cobrar','No necesito facturar','Comprar sin factura','Cobrar sin prisa','Factura no es urgente','Factura prioridad baja'])('evita inferencias: %s', title => expect(recommendPriority(title)).toBeNull());
  it('manual prevalece en captura y creación de servidor', () => {
    const title='Cobrar a Carlos', interpretation=interpretTask(title,timezone);
    expect(capturePayload(title,interpretation,{priority:'LOW'}).priority).toBe('LOW');
    expect(resolveTaskCreation({title,priority:'NORMAL'},timezone).priority).toBe('NORMAL');
    expect(resolveTaskCreation({title},timezone).priority).toBe('HIGH');
  });
  it('dictado aplica la sugerencia a cada tarea sin propagarla a las otras', () => {
    const result=runCapture({source:'dictation',text:'Cobrar a Carlos; comprar café',timezone});
    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map(task=>task.priority)).toEqual(['HIGH','NORMAL']);
  });
});

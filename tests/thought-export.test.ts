import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({find:vi.fn()}));
vi.mock('../src/lib/db',()=>({db:{thought:{findMany:mocks.find}}}));
import {exportWithThoughts} from '../src/lib/thought-export';
beforeEach(()=>vi.resetAllMocks());
describe('exportación privada de pensamientos',()=>{
 it('pagina por propietario y conserva contenido completo, estados y perfil',async()=>{const rows=Array.from({length:205},(_,i)=>({id:String(i).padStart(4,'0'),ownerId:'a',text:' texto completo\n ',status:i%2?'ARCHIVED':'CONVERTED'}));mocks.find.mockImplementation(async({where,take})=>rows.filter(row=>row.ownerId===where.ownerId&&(!where.id||row.id>where.id.gt)).slice(0,take));const response=exportWithThoughts('a',{email:'a@example.invalid',tasks:[]}),data=await response.json();expect(data.thoughts).toEqual(rows);expect(data.tasks).toEqual([]);expect(mocks.find).toHaveBeenCalledTimes(2);expect(mocks.find.mock.calls.every(call=>call[0].where.ownerId==='a')).toBe(true);expect(response.headers.get('cache-control')).toContain('no-store');});
 it('cancelar la descarga no sigue consultando la base',async()=>{mocks.find.mockResolvedValue([]);const reader=exportWithThoughts('a',{name:'Prueba'}).body!.getReader();await reader.read();await reader.cancel();expect(mocks.find.mock.calls.length).toBeLessThanOrEqual(1);});
 it('un error de infraestructura no expone secretos en el stream',async()=>{mocks.find.mockRejectedValue(new Error('private-database-secret'));await expect(exportWithThoughts('a',{}).json()).rejects.toThrow('EXPORT_UNAVAILABLE');});
});

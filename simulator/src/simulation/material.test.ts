import {afterEach,it,expect,vi} from 'vitest';
import {startRecord,abandonRecord} from '../ui/demoBridge';
afterEach(async()=>{await abandonRecord();vi.unstubAllGlobals();});
it('preserva a pesagem offline e não anuncia pontos quando o servidor está indisponível',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')));
 await expect(startRecord('Plástico',null)).resolves.toEqual({weight:38,points:0});
 await expect(startRecord('Metal',null)).resolves.toEqual({weight:24,points:0});
 await expect(startRecord('Papel',null)).resolves.toEqual({weight:15,points:0});
 await expect(startRecord('Metal',{sessionId:'abc',firstName:'Teste',expiresAt:''})).rejects.toThrow('offline');
});

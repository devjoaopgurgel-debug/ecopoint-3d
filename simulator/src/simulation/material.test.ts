import {afterEach,it,expect,vi} from 'vitest';
import {startRecord,checkPlatform} from '../ui/demoBridge';
import {materials,sampleFor} from './engineering';
afterEach(()=>vi.unstubAllGlobals());
it('preserva a pesagem didática sem rede e impede o início integrado sem identidade',async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 vi.stubGlobal('sessionStorage',{getItem:()=>null});
 expect(materials.map(material=>sampleFor(material,'standard').grams)).toEqual([38,24,15]);
 await expect(startRecord('Metal',null)).rejects.toThrow('Identifique');
 expect(fetch).not.toHaveBeenCalled();
});
it('exige um modo confirmado pelo servidor para sinalizar conexão',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(Response.json({mode:'fair'}))
  .mockResolvedValueOnce(Response.json({mode:'online'})).mockResolvedValueOnce(new Response(null,{status:503})));
 await expect(checkPlatform()).rejects.toThrow();
 await expect(checkPlatform()).resolves.toBe('fair');
 await expect(checkPlatform()).resolves.toBe('online');
 await expect(checkPlatform()).rejects.toThrow();
});

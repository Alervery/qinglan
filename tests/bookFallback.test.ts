import {afterEach,it,expect,vi} from 'vitest';
import {searchPortableBookPages,readPortableBookPages} from '../src/ai/bookClient';
afterEach(()=>vi.unstubAllGlobals());
it('can search and read the same offline book after a worker startup failure',async()=>{
 const constructor=vi.fn(function(){throw new Error('worker unavailable');});
 vi.stubGlobal('Worker',constructor);
 const result=await searchPortableBookPages('时间',{limit:1});
 expect(result.pages).toHaveLength(1);
 expect(await readPortableBookPages([result.pages[0].id])).toEqual(result.pages);
 expect(constructor).toHaveBeenCalledTimes(1);
});

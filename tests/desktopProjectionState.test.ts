import {it,expect} from 'vitest';
import {mergeProjection,type ProjectionState} from '../src/desktopProjectionState';

it('keeps image, settings and fallback sessions on independent cursors',()=>{
 const config={heading:90,locked:false,opacity:0.7};
 const prior:ProjectionState={config,configRevision:3,revision:7,sessionRevision:6,projection:{svg:'old',centerRadius:50,publishedAt:5}};
 const ack=mergeProjection(prior,{config:{...config,locked:true},revision:8,sessionRevision:9,configRevision:4});
 expect(ack).toMatchObject({revision:7,config:{locked:true},sessionRevision:6,projection:{svg:'old'}});
 const image=mergeProjection(ack,{config,configRevision:3,revision:8,projection:{svg:'new',centerRadius:50,publishedAt:7}});
 expect(image).toMatchObject({revision:8,config:{locked:true},sessionRevision:6,projection:{svg:'new'}});
 expect(mergeProjection(image,prior)).toEqual(image);
 const hidden={...image,lease:12,ownerSeenAt:0};
 expect(mergeProjection(hidden,{...image,lease:11,ownerSeenAt:100})).toMatchObject({lease:12,ownerSeenAt:0});
});

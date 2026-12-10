/** Cache only live, unchanged DOM. Identical markup in a replacement node must
 * still be fitted. Markup includes text, badges, authored styles and placement;
 * chart annotations cannot silently reuse an obsolete layout. */
export class CanvasLayoutCache {
 private entries=new Map<string,LayoutEntry>();
 private changed(entry:LayoutEntry){
  if(entry.observer?.takeRecords().length){entry.dirty=true;entry.observer.disconnect();}
  return entry.dirty;
 }
 private watch(entry:LayoutEntry){
  if(!entry.observer)return;
  // Stop after the first change. In particular, a moving square chart must not
  // keep allocating mutation records for every animated text on every frame.
  entry.observer.observe(entry.el,{subtree:true,childList:true,characterData:true,attributes:true});
 }
 unchanged(id:string,key:string,el:Element){
  const old=this.entries.get(id);if(!old||old.key!==key||old.el!==el)return false;
  if(!old.observer)return old.markup===el.innerHTML;
  if(!this.changed(old))return true;
  if(old.markup!==el.innerHTML)return false;
  // An idempotent DOM write is still the same layout, just as in the previous
  // exact-markup comparison. Resume observation once that is established.
  old.dirty=false;this.watch(old);return true;
 }
 save(values:{id:string;key:string;el:Element}[]){
  const next=new Map<string,LayoutEntry>();
  for(const {id,key,el} of values){
   let entry=this.entries.get(id);
   if(entry?.el!==el){entry?.observer?.disconnect();entry=undefined;}
   if(!entry){
    entry={key,el,markup:el.innerHTML,dirty:false};
    if(typeof MutationObserver!=='undefined'){
     const current=entry;
     entry.observer=new MutationObserver(records=>{if(records.length){current.dirty=true;current.observer?.disconnect();}});
     try{this.watch(entry);}catch{entry.observer.disconnect();entry.observer=undefined;}
    }
   }else{
    if(!entry.observer||this.changed(entry)||entry.key!==key)entry.markup=el.innerHTML;
    entry.key=key;entry.dirty=false;this.watch(entry);
   }
   next.set(id,entry);
  }
  for(const [id,entry] of this.entries)if(!next.has(id))entry.observer?.disconnect();
  this.entries=next;
 }
 dispose(){for(const entry of this.entries.values())entry.observer?.disconnect();this.entries.clear();}
}
interface LayoutEntry {key:string;el:Element;markup:string;dirty:boolean;observer?:MutationObserver;}

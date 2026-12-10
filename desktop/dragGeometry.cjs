function moveDragBounds(start,delta){
 if(!start||!delta||!['x','y','width','height'].every(key=>Number.isFinite(start[key]))||!Number.isFinite(delta.x)||!Number.isFinite(delta.y))return null;
 const next={x:Math.round(start.x+delta.x),y:Math.round(start.y+delta.y),width:Math.round(start.width),height:Math.round(start.height)};
 if(!Object.values(next).every(value=>Number.isSafeInteger(value)&&value>=-2147483648&&value<=2147483647)||next.width<1||next.height<1)return null;
 return next;
}
function resizeDragBounds(start,delta,corner){
 if(!moveDragBounds(start,delta)||!['nw','ne','sw','se'].includes(corner))return null;
 // One diagonal screen pixel changes the window side by one pixel.
 const change=((corner.endsWith('e')?1:-1)*delta.x+(corner.startsWith('s')?1:-1)*delta.y)/2;
 const size=Math.round(Math.max(80,Math.min(6000,start.width+change)));
 return {x:Math.round(start.x+(start.width-size)/2),y:Math.round(start.y+(start.height-size)/2),width:size,height:size};
}
function isInsideWidget(bounds,cursor){
 if(!bounds||!cursor||!['x','y','width','height'].every(key=>Number.isFinite(bounds[key]))||!Number.isFinite(cursor.x)||!Number.isFinite(cursor.y))return false;
 return bounds.width>0&&bounds.height>0&&cursor.x>=bounds.x&&cursor.y>=bounds.y&&cursor.x<bounds.x+bounds.width&&cursor.y<bounds.y+bounds.height;
}
function isInsideCenter(bounds,cursor,ratio){
 if(!Number.isFinite(ratio)||ratio<=0||ratio>1||!isInsideWidget(bounds,cursor))return false;
 const half=(Math.min(bounds.width,bounds.height)-14)*ratio/2+5;
 return Math.abs(cursor.x-bounds.x-bounds.width/2)<=half&&Math.abs(cursor.y-bounds.y-bounds.height/2)<=half;
}
module.exports={isInsideCenter,moveDragBounds,resizeDragBounds,isInsideWidget};

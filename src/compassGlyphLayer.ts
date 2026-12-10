import {paintCompassGlyphAtlas,type CompassGlyphAtlas} from './compassGlyphAtlas';

export interface CompassGlyphLayer {canvas:HTMLCanvasElement;backend:'webgl'|'2d';paint:(bearing:number)=>void;dispose:()=>void;}
let gpuUnavailable=false;
const vertex=`
attribute vec2 a_center;attribute vec2 a_offset;attribute vec2 a_uv;
uniform vec2 u_size;uniform vec2 u_rotation;
varying vec2 v_uv;varying vec2 v_position;
void main(){vec2 d=a_center-u_size*.5;vec2 p=vec2(u_rotation.x*d.x-u_rotation.y*d.y,u_rotation.y*d.x+u_rotation.x*d.y)+u_size*.5+a_offset;
v_uv=a_uv;v_position=p;gl_Position=vec4(p/u_size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const fragment=`precision highp float;
uniform sampler2D u_atlas;uniform vec2 u_size;uniform vec2 u_rotation;
varying vec2 v_uv;varying vec2 v_position;
void main(){vec2 d=v_position-u_size*.5;vec2 p=vec2(u_rotation.x*d.x+u_rotation.y*d.y,-u_rotation.y*d.x+u_rotation.x*d.y)+u_size*.5;
if(p.x<0.||p.y<0.||p.x>u_size.x||p.y>u_size.y)discard;gl_FragColor=texture2D(u_atlas,v_uv);}`;

/** Upload the same full-resolution atlas once. Heading changes rotate glyph
 * centers in one GPU draw; every glyph's ink remains screen upright. */
export function createCompassGlyphLayer(atlas:CompassGlyphAtlas,width:number,height:number,ratio:number,onContextLost?:()=>void):CompassGlyphLayer|null{
 const makeCanvas=()=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(width*ratio));c.height=Math.max(1,Math.round(height*ratio));return c;};
 if(!gpuUnavailable){
  const canvas=makeCanvas();let gl:WebGLRenderingContext|null=null;
  try{
   gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
   if(!gl)throw new Error('WebGL unavailable');
   const max=gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;if(atlas.canvas.width>max||atlas.canvas.height>max)throw new Error('Atlas exceeds GPU texture size');
   const shader=(type:number,source:string)=>{const s=gl!.createShader(type)!;gl!.shaderSource(s,source);gl!.compileShader(s);if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS)){gl!.deleteShader(s);throw new Error('Glyph shader unavailable');}return s;};
   const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram()!;
   gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Glyph program unavailable');gl.useProgram(program);
   const corners=[[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]],data=new Float32Array(atlas.sprites.length*36);let index=0;
   for(const sprite of atlas.sprites)for(const [x,y] of corners){data[index++]=sprite.center.x;data[index++]=sprite.center.y;data[index++]=x*sprite.displayWidth-sprite.anchorX;data[index++]=y*sprite.displayHeight-sprite.anchorY;data[index++]=(sprite.x+x*sprite.width)/atlas.canvas.width;data[index++]=(sprite.y+y*sprite.height)/atlas.canvas.height;}
   const buffer=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   for(const [name,offset] of [['a_center',0],['a_offset',8],['a_uv',16]] as const){const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,24,offset);}
   const texture=gl.createTexture()!;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas.canvas);if(gl.getError()!==gl.NO_ERROR)throw new Error('GPU atlas upload unavailable');gl.uniform1i(gl.getUniformLocation(program,'u_atlas'),0);gl.uniform2f(gl.getUniformLocation(program,'u_size'),width,height);
   const rotation=gl.getUniformLocation(program,'u_rotation');gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   let disposed=false;const lost=(event:Event)=>{event.preventDefault();gpuUnavailable=true;onContextLost?.();};canvas.addEventListener('webglcontextlost',lost);
   return {canvas,backend:'webgl',paint(bearing){if(disposed||gl!.isContextLost())return;const angle=bearing*Math.PI/180;gl!.uniform2f(rotation,Math.cos(angle),Math.sin(angle));gl!.clear(gl!.COLOR_BUFFER_BIT);gl!.drawArrays(gl!.TRIANGLES,0,atlas.sprites.length*6);},dispose(){if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',lost);gl!.deleteBuffer(buffer);gl!.deleteTexture(texture);gl!.deleteProgram(program);gl!.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();canvas.width=canvas.height=0;}};
  }catch{gpuUnavailable=true;gl?.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=canvas.height=0;}
 }
 const canvas=makeCanvas(),context=canvas.getContext('2d',{alpha:true,desynchronized:true});if(!context)return null;let disposed=false;
 return {canvas,backend:'2d',paint(bearing){if(!disposed)paintCompassGlyphAtlas(context,atlas,bearing,width,height);},dispose(){if(disposed)return;disposed=true;canvas.remove();canvas.width=canvas.height=0;}};
}

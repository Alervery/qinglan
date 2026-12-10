/** Decoration follows the real chart boundary, independent of the backdrop. */
export function CelestialCompassFrame({radius,shape}:{radius:number;shape:string}){
 const outline=(r:number)=>shape==='circle'?<circle r={r}/>:shape==='square'?<rect x={-r} y={-r} width={r*2} height={r*2}/>:<polygon points={Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return `${Math.cos(a)*r},${Math.sin(a)*r}`;}).join(' ')}/>;
 const edge=shape==='octagon'?100*Math.cos(Math.PI/8):100;
 return <g data-celestial-frame="ornate" pointerEvents="none" aria-hidden="true" transform={`scale(${radius/100})`} fill="none" stroke="#B99350" strokeWidth={.24} strokeLinejoin="round" strokeLinecap="round">
  <g stroke="#F8E8BD" strokeWidth={.85}>{outline(101.35)}</g>
  <g stroke="#97743C" strokeWidth={.30}>{outline(100.5)}{outline(102.3)}</g>
  <g stroke="#E4C68A" strokeWidth={.15}>{outline(101.15)}{outline(103)}</g>
  {Array.from({length:8},(_,i)=><g key={i} transform={`rotate(${i*45}) translate(0 ${-edge-1.1})`}>
   <g data-celestial-scroll stroke="#C5A365" strokeWidth={.25}>
    <path d="M-18 0 C-14 0 -15 -2 -12 -2 C-10 -2 -10 -5 -7 -4 C-3 -3 -5 -1 0 0 C5 -1 3 -3 7 -4 C10 -5 10 -2 12 -2 C15 -2 14 0 18 0"/>
    <path d="M-14 -.5 C-18 -5 -9 -6 -10 -2 M14 -.5 C18 -5 9 -6 10 -2 M-8 -3 C-10 -7 -3 -7 -4 -3 M8 -3 C10 -7 3 -7 4 -3"/>
    <path d="M-19 0 Q-22 -1 -20 -3 Q-18 -3 -19 -1 M19 0 Q22 -1 20 -3 Q18 -3 19 -1"/>
    <path d="M0 1 C-4 -1 -4 -5 0 -7 C4 -5 4 -1 0 1 Z M0 -1 C-2 -2 -1 -4 0 -5 C1 -4 2 -2 0 -1 Z"/>
    <path d="M-2 -4 Q-7 -5 -4 -7 Q-1 -7 -2 -4 M2 -4 Q7 -5 4 -7 Q1 -7 2 -4"/>
    <path d="M-12 .4 Q-8 3 -5 .6 M12 .4 Q8 3 5 .6 M-5 .6 Q0 4 5 .6"/>
    <circle cy={-7.8} r={.55} fill="#E8D3A2" stroke="#9B783D" strokeWidth={.18}/>
   </g>
   <path d="M-5 0 Q-3 -2.8 0 0 Q3 -2.8 5 0 M-5 0 Q-3 1.7 0 0 Q3 1.7 5 0 M-2 0 Q0 -4.3 2 0 Q0 2 -2 0 Z"/>
   <path d="M0 -2.5 L.65 -1.4 0 -.3 -.65 -1.4 Z" fill="#D9BC7B"/>
   <path d="M-6 0 H-8 M6 0 H8" strokeWidth={.12}/>
  </g>)}
 </g>;
}

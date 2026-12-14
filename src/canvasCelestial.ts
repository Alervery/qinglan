import type {CanvasPalette,PaletteElement} from './canvasPalette';

// Design colors only. Entity ownership and chart rules stay in canvasPalette.
export const celestialColors={paper:'#F7F3E8',ink:'#283B56',muted:'#596879',gold:'#BEA16B',grid:'#B6AD9B',focus:'#355D86',alert:'#9B514C'};
export const celestialElements:Record<PaletteElement,string>={木:'#B8CDCA',火:'#E6CAC6',土:'#D5D6D2',金:'#EFE2BE',水:'#C7DAE9'};
export function celestialFill(palette:CanvasPalette,element:PaletteElement,fallback:string){return palette==='celestial'?celestialElements[element]:fallback;}

// Kept inside the SVG so standalone exports retain text and state styling.
export const celestialSvgStyles=`
svg[data-canvas-palette="celestial"] text{fill:#283B56}
svg[data-canvas-palette="celestial"] [data-element] text,
svg[data-canvas-palette="celestial"] [data-extension-location],
svg[data-canvas-palette="celestial"] [data-stem-title],
svg[data-canvas-palette="celestial"] [data-yuan] text{fill:#596879}
svg[data-canvas-palette="celestial"] [data-canvas-cell]>path:first-child,
svg[data-canvas-palette="celestial"] [data-sector-border]{stroke:#B6AD9B}
svg[data-canvas-palette="celestial"] [data-fixed-grid] path{stroke:#8C877A}
svg[data-canvas-palette="celestial"] [data-element] rect{fill:#F4EBD7;stroke:#BEA16B;stroke-width:.5}
svg[data-canvas-palette="celestial"] [data-insertion-preview="true"] [data-canvas-cell]>path:first-child,
svg[data-canvas-palette="celestial"] [data-insertion-preview="true"] [data-sector-border]{stroke:#355D86}
svg[data-canvas-palette="celestial"] [data-mountain-category="branch"] [data-label-primary]{fill:#326D6A}
svg[data-canvas-palette="celestial"] [data-mountain-category="stem"] [data-label-primary]{fill:#745993}
svg[data-canvas-palette="celestial"] [data-mountain-category="corner"] [data-label-primary]{fill:#82785F}
svg[data-canvas-palette="celestial"] [data-selection-highlight] path{fill:#355D86}
svg[data-canvas-palette="celestial"] [data-selection-highlight] :is(circle,polygon){stroke:#355D86}
svg[data-canvas-palette="celestial"] [data-reading-outline] :is(circle,polygon){stroke:#355D86}
svg[data-canvas-palette="celestial"] [data-extension-palace-borders] path{stroke:#A99A7F}
svg[data-canvas-palette="celestial"] [data-hour-marker] text{fill:#355D86}
svg[data-canvas-palette="celestial"] :is([data-heaven-condition-layer],[data-gui-net],[data-door-control]) text{fill:#9B514C}
svg[data-canvas-palette="celestial"] [data-theme-backplate]{pointer-events:none}
`;

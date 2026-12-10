import type {Chart} from './domain';
import {ChartReferenceClocks} from './ChartReferenceTime';
import {useTimeSettings} from './TimeSettings';
import type {TimeOptions} from './timeBasis';
import './chartTimeControls.css';

/** The saved shared setting remains the only solar-time switch. */
export function ChartTimeControls({chart,live,onBeforeChange}:{chart:Chart;live:boolean;onBeforeChange?:(solar:boolean,scene:TimeOptions['scene'])=>void}){
 const timing=useTimeSettings(),scene=chart.timeBasis?.scene||timing.settings.scene;
 // Legacy snapshots without calibration metadata retain their Beijing basis.
 const checked=chart.timeBasis?.solar===true;
 return <span className="chart-time-controls"><label className="chart-solar-toggle" onClick={event=>event.stopPropagation()}><input type="checkbox" aria-label="当前盘使用真太阳时" checked={checked} disabled={!timing.sharedReady} onChange={event=>{const solar=event.target.checked;onBeforeChange?.(solar,scene);timing.setSettings({...timing.settings,[scene==='birth'?'birthSolar':'questionSolar']:solar});}}/>真太阳时</label><ChartReferenceClocks chart={chart} live={live}/></span>;
}

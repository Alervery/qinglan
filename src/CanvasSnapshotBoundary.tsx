import {Component,type ReactNode} from 'react';
type Props={changeKey:string;beforeChange:()=>void;children:ReactNode};
/** Context/time-setting changes must snapshot the visible chart before React
 * replaces its terms, just like a direct next-hour click does. */
export class CanvasSnapshotBoundary extends Component<Props>{
 getSnapshotBeforeUpdate(previous:Props){if(previous.changeKey!==this.props.changeKey)this.props.beforeChange();return null;}
 componentDidUpdate(){}
 render(){return this.props.children;}
}

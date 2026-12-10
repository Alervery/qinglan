import {notebookAlertWindows,type NotebookAlertRequest} from './alerts';
self.onmessage=(event:MessageEvent<NotebookAlertRequest>)=>{try{self.postMessage({type:'done',alerts:notebookAlertWindows(event.data)});}catch(error){self.postMessage({type:'error',error:error instanceof Error?error.message:'吉时预排未完成'});}};

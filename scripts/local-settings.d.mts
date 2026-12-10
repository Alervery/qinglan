import type {IncomingMessage,ServerResponse} from 'node:http';
import type {SharedSettings,SharedSection} from '../src/sharedLocalSettings';
import type {PersonProfileData,TimeSettings} from '../src/timeSettingsStore';
export function localSettingsDirectory():string;
export function createLocalSettingsStore(directory?:string):{
 file:string;read():SharedSettings;bootstrap(values:{profile?:PersonProfileData;settings?:TimeSettings}):SharedSettings;
 save(section:SharedSection,value:PersonProfileData|TimeSettings,revision:number):SharedSettings;
 clearProfile(revision:number):SharedSettings;
};
export function createLocalSettingsMiddleware(store?:ReturnType<typeof createLocalSettingsStore>):(req:IncomingMessage,res:ServerResponse,next:()=>void)=>Promise<void>;

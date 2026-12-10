import mobileDefaults from '../data/new-user-mobile-defaults.json';
import {defaultTimeSettings} from './timeSettingsStore';

export const newUserDefaultsKey='qinglan-new-user-defaults-v1';
type PreferenceStorage=Pick<Storage,'length'|'key'|'getItem'|'setItem'>;

/** Apply the distribution template once, before preference modules are evaluated.
 * An existing installation keeps its own settings, including deliberately empty ones. */
export function applyNewUserDefaults(storage:PreferenceStorage):'applied'|'existing'{
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i)||'';
  if(key.startsWith('qinglan-')||key.startsWith('qinglan.'))return 'existing';
 }
 for(const [key,value] of Object.entries(mobileDefaults.storage))storage.setItem(key,value);
 storage.setItem('qinglan-time-settings-v1',JSON.stringify(defaultTimeSettings));
 storage.setItem(newUserDefaultsKey,mobileDefaults.version);
 return 'applied';
}

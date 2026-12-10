/** Cache formatter construction, never timestamps, offsets or formatted data.
 * Requiring an explicit zone prevents stale system-zone defaults. */
const formatters=new Map<string,Intl.DateTimeFormat>();
export function timeFormatter(locale:string,options:Intl.DateTimeFormatOptions&{timeZone:string}){
 const key=JSON.stringify([locale,Object.entries(options).sort(([a],[b])=>a<b?-1:a>b?1:0)]);
 const known=formatters.get(key);if(known){formatters.delete(key);formatters.set(key,known);return known;}
 const formatter=new Intl.DateTimeFormat(locale,options);formatters.set(key,formatter);
 if(formatters.size>64)formatters.delete(formatters.keys().next().value!);
 return formatter;
}

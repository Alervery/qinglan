import type {ScoreFacts} from './core.mjs';
/** Only explicit subject statements. Do not infer detention, office, or gender from a topic. */
export function explicitSubjectContext(text:string):Pick<ScoreFacts,'subjectRole'>{
 const roles:NonNullable<ScoreFacts['subjectRole']>[]=[];
 if(/(?:我是|问的是|对象是|本人是)(?:一名)?(?:在押者|在囚者|服刑者|被羁押的人)/.test(text))roles.push('detained');
 if(/(?:我是|问的是|对象是|本人是)(?:一名)?(?:在任官员|任职官员)/.test(text))roles.push('official');
 if(/(?:我是|问的是|对象是|本人是)(?:一名)?(?:普通当事人|普通人)/.test(text))roles.push('ordinary');
 return roles.length===1?{subjectRole:roles[0]}:{};
}

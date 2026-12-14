/** Public corpus generator. Only project-written prose and factual entity identities. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,x)=>{mkdirSync(p.slice(0,p.lastIndexOf('/')),{recursive:true});writeFileSync(p,JSON.stringify(x,null,2)+'\n');};
const out='knowledge/architecture-v1';
const identities=read('knowledge/public-demo/identities.json');
const source='青岚公开版 · 项目自写演示说明';
const explanations={
 '九宫':'九宫是盘面的位置框架。固定方位与本局移动到该位置的星、门、干属于不同信息，阅读时应分别核对。',
 '天盘':'天盘在这里表示本局动态排布的一层。请先确认具体成员和当前宫位，再与固定底图比较。',
 '地盘':'地盘与天盘分别显示，不能把同名天干当成同一个位置。具体取法以所选计算口径为准。',
 '真太阳时':'真太阳时会按经度和日期修正时刻。开关、地点与换日口径应一起保存，避免在读取历史盘时悄悄改变输入。',
 '五行':'五行是传统分类标签。界面颜色用于区分属性，不代表当前事项必然顺利或受阻。',
 '时区':'同一个实际时刻在不同地区显示的钟表时间不同。历史时间还需考虑当地当时采用的规则。',
 '开门':'开门是八门中的一个名称。它的固定本位与本局落宫分别显示；仅凭名称不能替代当前事项的完整条件。',
 '天辅':'天辅是九星中的一个名称。查看本位、动态落宫和其他层的关系时，应保留各自的身份。'
};
const dictionary=identities.map(item=>({...Object.fromEntries(['id','name','aliases','system','category','related','status','groups'].map(k=>[k,item[k]])),
 brief:explanations[item.name]||`${item.name}属于${item.system}中的${item.category}。公开演示展示名称与盘面身份。`,
 detail:(explanations[item.name]||`本条目用于识别${item.name}在${item.system}中的位置与类别。`)+'\n本公开版不附完整书籍、私人校注或原文扫描。需要更详细的作者取法时，请自行提供有权使用且可追溯的资料。',sources:['public-demo'],location:source}));
write(out+'/dictionary-compat.json',dictionary);write(out+'/identity.json',identities);
write(out+'/reader-index.json',Object.fromEntries(dictionary.map(item=>[item.id,{brief:item.brief,entries:[]}] )));
write(out+'/term-provenance.json',Object.fromEntries(identities.map(x=>[x.id,{sources:['public-demo'],location:source}])));
const guides=[
 ['固定与动态','先看固定九宫与方位，再看本局星、门、干的动态落点。不要因为动态成员换宫就改写固定宫位的属性。'],
 ['时间与地点','起局时间、出生时间和当前地点是不同输入。请填写自己的资料；演示不预置任何人的出生记录或历史问题。'],
 ['使用评分与 AI','机械分数是规则计算输出，不是成功概率。AI 只解释实际提供的资料；未提供的全文和条件不能假装已经核对。']
];
const books=[{id:'N',title:'青岚公开演示说明',author:'Alervery contributors'}];
const evidence=[],quotes=[],methods=[];
guides.forEach(([title,text],i)=>{
 const id='PUBLIC-'+(i+1),quoteRef='public-quote-'+i,evidenceId='public-evidence-'+i;
 quotes.push({id:quoteRef,text});
 const locator={bookId:'N',bookTitle:books[0].title,author:books[0].author,pdfPage:0,pdfUnit:'project-note',printedPage:'不适用',side:'',region:'',mdAnchor:id,quote:text};
 evidence.push({id:evidenceId,author:books[0].author,bookId:'N',bookTitle:books[0].title,version:'public-0.4.0',pages:{pdfPage:0,pdfUnit:'project-note',printedPage:'不适用',side:''},locator,quoteRef,quoteKind:'project-written',context:{region:'',mdAnchor:id}});
 methods.push({id,kind:'note',bookId:'N',title,author:books[0].author,school:'项目使用说明',status:'project_written',statusLabel:'自写演示',defaultEligible:false,summary:text,role:'使用与阅读说明',originalUse:'公开版使用教学',howToUse:text,preconditions:['先核对自己的实际输入与所选口径'],exceptions:['不是现代书籍全文或已核的完整作者取法'],confusions:['示例说明与传统原文分开'],example:null,scope:['项目使用说明'],collection:'note',evidenceRefs:[evidenceId],excerptRefs:{display:quoteRef,original:quoteRef},ruleDefinition:null});
});
for(const [name,value] of Object.entries({books,evidence,quotations:quotes,methods}))write(out+'/'+name+'.json',value);
write(out+'/encyclopedia.json',{version:'public-0.4.0',editorialPolicy:'项目自写演示，不含现代整书或私人校注',sources:{'public-demo':{title:source,url:'https://github.com/Alervery/qinglan',author:'Alervery contributors'}},families:{},articles:Object.fromEntries(dictionary.map(t=>[t.id,{termId:t.id,name:t.name,system:t.system,familyId:null,brief:t.brief,meaning:t.detail,legacyRefs:[],editorialStatus:'public-demo',sourceNotes:'项目自写说明',evidenceRefs:['public-demo']}]))});
write(out+'/technical-index.json',Object.fromEntries(dictionary.map(t=>[t.name,source])));
write(out+'/index.json',{version:1,termIds:dictionary.map(t=>t.id),methods:methods.map(x=>({id:x.id,title:x.title,author:x.author,bookId:x.bookId,kind:x.kind,evidenceRefs:x.evidenceRefs})),evidenceIds:evidence.map(x=>x.id)});
const files=['books','evidence','quotations','methods','dictionary-compat','identity','encyclopedia','term-provenance','reader-index','technical-index','index'].map(name=>{const path=out+'/'+name+'.json',bytes=readFileSync(path);return {path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};});
write(out+'/release-manifest.json',{schemaVersion:1,decisionVersion:'public-demo-0.4.0',version:'public-demo-0.4.0',generationCommand:'node scripts/build-knowledge.mjs',files,inputs:[],sourceReview:'自写演示；没有完整私人书库'});
write('src/ai/bookSources.json',{version:'public-demo-0.4.0',entries:guides.map(([title,body],i)=>({id:'PUBLIC-GUIDE-'+i,bookId:'N',bookTitle:books[0].title,author:books[0].author,pdfPage:0,pdfUnit:'project-note',title,printedPages:[],mdLineStart:0,mdLineEnd:0,body,transcriptionNotice:'项目自写使用说明，不是书籍转录或已核扫描页。'}))});
console.log(JSON.stringify({edition:'public-demo',entityNames:dictionary.length,projectWrittenGuides:guides.length}));

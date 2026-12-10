/** Shared by chat and daily analysis; presentation does not decide the timing. */
export const timingAnswerVersion='timing-table-v1';

/** A requested timing comparison must survive the model's final prose formatting. */
export function assertTimingAnswerTable(summary:string,question:string){
 if(!/(?:择时|吉时|好时辰|好时机|最佳时|日内最佳|哪天|几点|什么时候|何时|今天剩余|剩下的时辰|(?:未来|扩大).{0,8}(?:天|日|周|小时))/.test(question))return;
 if(/(?:什么是|是什么意思|解释.{0,8}(?:择时|吉时)|择时原理)/.test(question))return;
 const columns=(line:string)=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(v=>v.trim());
 const lines=summary.split(/\r?\n/);
 const hasTable=lines.some((line,i)=>line.includes('|')&&columns(line).length===5&&
  columns(lines[i+1]||'').length===5&&columns(lines[i+1]||'').every(v=>/^:?-{3,}:?$/.test(v))&&
  (lines[i+2]||'').includes('|')&&columns(lines[i+2]||'').length===5);
 if(!hasTable)throw new Error('择时比较请在summary内补全五列表格：日期与时段、方位／宫位、助力与配合、限制、建议；保留结论和时间口径，只列实际已取得的盘面，未查询处明确写未查询。');
}

export const timingAnswerGuide=`【择时回答格式】
用户问吉时、哪天/几点适合、今天剩余时辰、未来几天或一周的好时机，或本次回答比较多个行动时段时，summary必须用“结论 → 时间口径与范围 → 时段对照表 → 选择理由”的顺序，不要只写一大段文字。此规范适用于所有模型和所有事项，不限博戏。
1. 先用一两句直接说优先选哪段、备选哪段，或本范围没有合适时段。相对较好与条件齐整分开，不能把最高候选直接叫大吉。
2. 表格前说明绝对日期范围、实际已比较到哪里、地点、真太阳时开关及换日口径。日常钟表时间按地点时区显示；国内通常写北京时间，不能把有效真太阳时混在同一列。真太阳时只用于对应盘面的计算。跨日、真太阳时换时或交节边界沿用实际盘面，不强行写成整点两小时，不拿当前预览盘冒充现在。
3. summary内使用Markdown表格，表头为：
| 日期与时段（北京时间或实际地点钟表时间） | 方位／宫位 | 助力与配合 | 限制 | 建议 |
| --- | --- | --- | --- | --- |
每行都写清具体日期和起止时间；可另附时柱。助力与配合写实际相关星、门、神、天盘主干/地盘干/寄干及成立条件，限制写真正影响本次选择的条件，建议用“优先／备选／不优先／避开／待查”等短句并说原因。每格用短句，不把长段落塞进表格；格内分隔用顿号或分号，不写裸竖线。不得复制其他问题或示例的时辰、方向和配合。
4. 当天剩余只有少量时段时逐段列出；跨多天则按日期列优先候选、备选及应避开的代表时段，交代其余范围是否已查完。没有好时机时仍列已查时段及限制，不为凑推荐改判；“最吉”要说明是已查范围内的比较。
5. 具体时辰与方向必须来自实际取得的盘面。先用get_chart取得用户要求比较的候选时刻；日级输入已含windows则使用已有时段，必要时展开。只查了部分日期，就明确说已查范围；未取盘的日期可合并一行写“未查询”，方位和条件留“—”，不能排出虚构顺序，也不能把未查询说成无吉时。不确定的完整时段边界直接标明，不凭单个时刻补造起止。
6. 表后用两三句解释优先项为何胜过备选、还有哪条限制。说明方位用于哪项行动；门落宫、移动去向、身体面向、背靠与手机朝向分别判断，不能自动互换，未明确坐向取法时不要编造“背旺面衰”的坐法。主客与取用依具体问题和完整作者条件判断，不按固定加减分表生成建议。
表格必须放在summary字符串里，换行按JSON字符串规范转义；judgment保留简短结论，actions保留具体动作。使用原有报告对象，不在JSON外输出表格。缺少地点等关键输入、尚不能比较时，可先给clarification说明具体缺项。资料与原文仍放sources，不夹入表格。`;

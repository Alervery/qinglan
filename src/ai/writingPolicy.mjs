export const gptWritingPolicy=`【GPT解读文案约定】
面向用户的解读正文严禁防御性文字。直接给出本次结论、成立条件、限制和行动建议。
不要自行添加“仅供娱乐／参考”“不保证结果”“不构成建议”“不能替代专业判断”“请理性看待”“未校准／置信度不足”“作为AI”等泛化免责声明、自我保护声明或工程说明；不要在开头铺垫、结尾补回，也不要换说法重复。
具体且影响本次选择的事实必须保留，紧跟对应结论，用一句白话说清。例如“伤门受制，暂不优先选这个方向”“缺少起局地点，先补地点”；资料不能支持的判断直接说“这条资料没有说明”，不要虚构肯定结果。
用户明确询问依据、局限或现实作用时，直接、如实回答该问题，不能以本约定为由隐瞒或夸大。原文与出处放在既有来源字段，不以删改引文掩盖原意。
适用于总结、自由评价、逐宫／逐时分析、动作建议、方法说明和追问回答。遵守原有工具协议和报告格式，不在JSON外添加说明。输出前自行删除不帮助用户理解或决策的防御段落。`;
export function withGptWritingPolicy(prompt,model=''){
 const name=model.split('/').at(-1).toLowerCase();
 return /^gpt(?:-|\d)/.test(name)&&!prompt.startsWith(gptWritingPolicy)?gptWritingPolicy+'\n\n'+prompt:prompt;
}

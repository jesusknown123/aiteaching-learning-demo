import {courses} from './curriculum.mjs';
import {schemas,makeMessages,parseAI,applyAI,buildRoute} from './learning.mjs';
export async function runLearning(b,io){
 if(!schemas[b.action])throw Error('不支持的学习任务');
 if(typeof b.text!=='string'||!b.text.trim()||b.text.length>22000)throw Error('请填写学习内容，长度不超过22000字');
 const start=Date.now(),initial=await io.get();const sub=initial.sub;
 if(b.nodeId&&!courses[b.subject].nodes.some(n=>n.id===b.nodeId))throw Error('知识点不属于当前科目');
 if(b.action==='grade'){
  if(!sub.practice||sub.practice.completed||sub.practice.generatedAt!==b.practiceId)throw Error('这组题已完成或已更新，请重新打开当前练习');
  let answers;try{answers=JSON.parse(b.text)}catch{throw Error('作答格式无效')}
  if(!Array.isArray(answers)||!answers.some(a=>String(a.answer||'').trim()))throw Error('请先填写至少一道题的答案');
 }
 await io.reserve();
 const d=await io.call(makeMessages(initial.student,b.subject,sub,b.action,b.text,b.nodeId),b.action==='chat');
 await io.log(d,Date.now()-start,b.action);
 const result=parseAI(d.choices?.[0]?.message?.content);
 let record;
 for(let attempt=0;attempt<3;attempt++){
  const current=await io.get();
  if(b.action==='grade'&&current.sub.practice?.generatedAt!==b.practiceId)throw Error('练习已更新，本次结果未覆盖新练习');
  const next=structuredClone(current.sub);record=applyAI(next,b.subject,b.action,b.text,result,b.nodeId);
  record.model=d.model||'deepseek-flash';record.usage=d.usage||{};
  next.route=buildRoute(next,b.subject,next.routeTargets);
  if(await io.put(next,current.version))return {result,record,route:next.route};
 }
 throw Error('学情刚被更新，请重试。本次结果未覆盖其他记录。');
}

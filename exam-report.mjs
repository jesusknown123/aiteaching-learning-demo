export function normalizeExamQuestions(questions,validIds){
 if(questions===undefined)return [];
 if(!Array.isArray(questions)||questions.length>80)throw Error('逐题分析格式不完整，请重试');
 const seen=new Set(),text=(v,n=2500)=>typeof v==='string'?v.trim().slice(0,n):'';
 return questions.map((q,i)=>{
  if(!q||typeof q!=='object')throw Error('题目分析格式无效');
  const id=text(q.id,80)||String(i+1);if(seen.has(id))throw Error('分析结果题号重复，请重试');seen.add(id);
  let status=['correct','incorrect','unanswered','unclear'].includes(q.status)?q.status:'unclear';
  if(!text(q.studentAnswer))status='unanswered';
  const correct=status==='correct'?true:status==='incorrect'?false:null;
  const maxScore=Number.isFinite(q.maxScore)&&q.maxScore>0&&q.maxScore<=200?q.maxScore:null;
  const score=correct!==null&&maxScore!==null&&Number.isFinite(q.score)&&q.score>=0&&q.score<=maxScore?q.score:null;
  return {id,question:text(q.question),studentAnswer:text(q.studentAnswer),referenceAnswer:text(q.referenceAnswer),status,correct,score,maxScore,topicIds:[...new Set((Array.isArray(q.topicIds)?q.topicIds:[]).filter(id=>validIds.has(id)))],evidence:text(q.evidence),missing:text(q.missing),next:text(q.next),explanation:text(q.explanation)};
 });
}

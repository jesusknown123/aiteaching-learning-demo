// Class membership is shared by the page and the preparation service.
export function preparationClasses(students){
 const groups=new Map();
 for(const student of students){
  const id=student.classId||'demo-'+(student.grade||'高一');
  if(!groups.has(id))groups.set(id,{id,name:student.className||((student.grade||'高一')+' · 模拟班'),studentIds:[]});
  groups.get(id).studentIds.push(student.id);
 }
 return [...groups.values()];
}

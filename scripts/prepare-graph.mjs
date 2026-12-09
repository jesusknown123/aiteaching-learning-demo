import fs from 'node:fs';
import {courses} from '../curriculum.mjs';
const literal=s=>"'"+String(s).replaceAll('\\','\\\\').replaceAll("'","\\'").replaceAll('\n','\\n')+"'";
let cypher='// 教材知识图谱。PREREQUISITE_FOR 表示建议先修关系。\nCREATE CONSTRAINT knowledge_id IF NOT EXISTS FOR (k:Knowledge) REQUIRE k.id IS UNIQUE;\n';
for(const [subject,c]of Object.entries(courses)){const bid=subject==='数学'?'math-a1':'physics-1';cypher+=`MERGE (b:Book {id:${literal(bid)}}) SET b.title=${literal(c.title)},b.subject=${literal(subject)};\n`;for(const [i,title]of c.chapters.entries()){const cid=bid+':chapter-'+i;cypher+=`MERGE(c:Chapter {id:${literal(cid)}}) SET c.name=${literal(title)},c.chapterIndex=${i} WITH c MATCH(b:Book {id:${literal(bid)}}) MERGE(b)-[:HAS_CHAPTER]->(c);\n`}
for(const n of c.nodes){const nid=bid+':'+n.id,cid=bid+':chapter-'+n.chapter;cypher+=`MERGE(k:Knowledge {id:${literal(nid)}}) SET k.localId=${literal(n.id)},k.name=${literal(n.name)},k.subject=${literal(subject)},k.section=${literal(n.section)},k.page=${n.page||'null'},k.summary=${literal(n.summary)} WITH k MATCH(c:Chapter {id:${literal(cid)}}) MERGE(c)-[:HAS_KNOWLEDGE]->(k);\n`}
for(const n of c.nodes)for(const p of n.prerequisites)cypher+=`MATCH(a:Knowledge {id:${literal(bid+':'+p)}}),(b:Knowledge {id:${literal(bid+':'+n.id)}}) MERGE(a)-[r:PREREQUISITE_FOR]->(b) SET r.kind='教学建议';\n`;
}
fs.writeFileSync('public/curriculum.cypher',cypher);
fs.writeFileSync('neo4j/curriculum.json',JSON.stringify(courses,null,2));
for(const [s,c]of Object.entries(courses)){const ids=new Set(c.nodes.map(n=>n.id));const visiting=new Set(),visited=new Set();function dfs(id){if(visiting.has(id))throw Error('图谱存在环 '+id);if(visited.has(id))return;visiting.add(id);const n=c.nodes.find(n=>n.id===id);for(const p of n.prerequisites){if(!ids.has(p))throw Error('缺少先修知识点 '+p);dfs(p)}visiting.delete(id);visited.add(id)}c.nodes.forEach(n=>{dfs(n.id);if(!n.page)throw Error('缺少教材章节页码 '+n.id)});console.log(s,c.nodes.length+'节点',c.nodes.reduce((a,n)=>a+n.prerequisites.length,0)+'关系','页码与无环关系检查通过')}

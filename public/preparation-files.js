import {unzipSync} from './vendor/fflate.js';
const limit=50000;
function xmlDoc(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('材料结构损坏，请重新导出文件');return doc}
const decode=bytes=>new TextDecoder('utf-8').decode(bytes);
const xmlText=text=>[...xmlDoc(text).getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).filter(Boolean).join('\n');
const assetPath=(base,target)=>{const parts=(base+'/'+target).split('/'),out=[];for(const p of parts){if(p==='..')out.pop();else if(p&&p!=='.')out.push(p)}return out.join('/')};
export function extractOffice(bytes,kind){
 let expanded=0;
 const entries=unzipSync(bytes,{filter:file=>{const needed=/^(word\/(document|footnotes|endnotes)\.xml|ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml|notesSlides\/notesSlide\d+\.xml))$/.test(file.name);if(!needed)return false;expanded+=file.originalSize;if(expanded>12*1024*1024||file.originalSize>4*1024*1024)throw Error('材料解压后过大，请分段导出');return true}});
 let text;
 if(kind==='docx'){
  if(!entries['word/document.xml'])throw Error('不是有效的DOCX文件');
  text=['【Word 正文】',xmlText(decode(entries['word/document.xml'])),...['word/footnotes.xml','word/endnotes.xml'].filter(k=>entries[k]).map(k=>'【注释】\n'+xmlText(decode(entries[k])))].join('\n\n');
 }else{
  let slides=Object.keys(entries).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));
  if(entries['ppt/presentation.xml']&&entries['ppt/_rels/presentation.xml.rels']){
   const rels=new Map([...xmlDoc(decode(entries['ppt/_rels/presentation.xml.rels'])).getElementsByTagNameNS('*','Relationship')].map(r=>[r.getAttribute('Id'),assetPath('ppt',r.getAttribute('Target'))]));
   const ordered=[...xmlDoc(decode(entries['ppt/presentation.xml'])).getElementsByTagNameNS('*','sldId')].map(el=>rels.get(el.getAttribute('r:id'))).filter(k=>entries[k]);if(ordered.length)slides=ordered;
  }
  if(!slides.length)throw Error('未找到有效的PPTX幻灯片');
  text=slides.map((k,i)=>`【幻灯片 ${i+1}】\n${xmlText(decode(entries[k]))||'[该页未提取到文字，请补充图片或讲解说明]'}`).join('\n\n');
 }
 if(text.length>limit)throw Error('材料超过50000字，请按本次课的内容分段上传');
 if(text.replace(/【[^】]*】|\s/g,'').length<10)throw Error('未提取到足够正文；如果材料主要是图片，请上传截图或导出PDF');
 return {text,notice:'已提取正文文字，公式、图表及图片内容请核对或补充截图。'};
}
async function readBytes(file){return new Uint8Array(await file.arrayBuffer())}
async function imageData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=()=>reject(Error('图片读取失败'));r.onload=()=>resolve(r.result);r.readAsDataURL(file)})}
export async function readPreparationFile(file,{recognize,onProgress=()=>{}}){
 const ext=file.name.split('.').pop().toLowerCase();
 if(file.size>20*1024*1024)throw Error('单个材料请小于20MB');
 if(['txt','md'].includes(ext)){const text=await file.text();if(text.length>limit)throw Error('文本超过50000字，请分段上传');return {text,kind:ext.toUpperCase()}}
 if(['docx','pptx'].includes(ext))return {...extractOffice(await readBytes(file),ext),kind:ext.toUpperCase()};
 if(['png','jpg','jpeg','webp'].includes(ext)){
  if(file.size>4*1024*1024)throw Error('单张图片请小于4MB');onProgress('正在识别图片文字…');return {text:await recognize(await imageData(file)),kind:'图片',notice:'图片识别结果可在原文框中核对与修改。'};
 }
 if(ext==='pdf'){
  onProgress('正在读取PDF…');const pdfjs=await import('./vendor/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.mjs';
  const task=pdfjs.getDocument({data:await readBytes(file),isEvalSupported:false,useSystemFonts:true,cMapUrl:'/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/vendor/standard_fonts/',useWasm:false});let pdf;
  try{
   pdf=await task.promise;if(pdf.numPages>30)throw Error('PDF最多支持30页，请先截取本次课的页面');
   const pages=[];let scanned=0,total=0;
   for(let i=1;i<=pdf.numPages;i++){
    onProgress(`正在读取PDF第 ${i}/${pdf.numPages} 页…`);const page=await pdf.getPage(i),content=await page.getTextContent();let text=content.items.map(x=>typeof x.str==='string'?x.str+(x.hasEOL?'\n':' '):'').join('').trim();
    if(text.replace(/\s/g,'').length<15){
     if(++scanned>6)throw Error('扫描PDF每次最多识别6页，请分段上传');
     onProgress(`正在识别PDF第 ${i} 页…`);const viewport=page.getViewport({scale:Math.min(2,1600/page.getViewport({scale:1}).width)}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
     await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;text=await recognize(canvas.toDataURL('image/jpeg',.85));canvas.width=0;canvas.height=0;
    }
    total+=text.length;if(total>limit)throw Error('PDF文字超过50000字，请分段上传');pages.push(`【PDF 第 ${i} 页】\n${text}`);page.cleanup();
   }
   return {text:pages.join('\n\n'),kind:'PDF',notice:'已按页提取文字，请核对公式、图表和识别内容。'};
  }catch(e){if(e.name==='PasswordException')throw Error('PDF有密码保护，请解密后再上传');throw e}finally{await task.destroy()}
 }
 throw Error('请上传PPTX、DOCX、PDF、TXT、MD或图片；旧版PPT/Word请另存为新格式');
}

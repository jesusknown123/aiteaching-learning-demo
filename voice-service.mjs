const voiceRates=new Set([8000,16000,22050,24000,32000,44100,48000]);
export function parseVoiceAudio(value){
 if(typeof value!=='string'||value.length>5600000||!/^data:audio\/(?:wav|x-wav);base64,[A-Za-z0-9+/=]+$/.test(value))throw Error('请上传有效的WAV录音');
 let bytes;try{bytes=Uint8Array.from(atob(value.split(',')[1]),c=>c.charCodeAt(0))}catch{throw Error('录音数据损坏，请重新录音')}
 if(bytes.length<44||bytes.length>4*1024*1024)throw Error('录音文件须在4MB以内');
 const v=new DataView(bytes.buffer),tag=(i,n)=>String.fromCharCode(...bytes.subarray(i,i+n));
 if(tag(0,4)!=='RIFF'||tag(8,4)!=='WAVE')throw Error('录音不是有效的WAV格式');
 let format,channels,rate,bits,dataBytes=0;
 for(let i=12;i+8<=bytes.length;){const size=v.getUint32(i+4,true),end=i+8+size;if(end>bytes.length)throw Error('录音文件不完整');const id=tag(i,4);if(id==='fmt '&&size>=16){format=v.getUint16(i+8,true);channels=v.getUint16(i+10,true);rate=v.getUint32(i+12,true);bits=v.getUint16(i+22,true)}if(id==='data')dataBytes+=size;i=end+(size%2)}
 if(format!==1||bits!==16||![1,2].includes(channels)||!voiceRates.has(rate)||!dataBytes)throw Error('请使用16位PCM录音格式');
 const durationMs=Math.round(dataBytes/(rate*channels*2)*1000);
 if(durationMs<300)throw Error('录音太短，请说完一句话后再结束');if(durationMs>61000)throw Error('每次语音输入最多60秒，请分段描述');
 return {bytes,durationMs,rate};
}
export async function runVoiceTranscription(b,io){
 const audio=parseVoiceAudio(b.audio);await io.reserve();const start=Date.now(),r=await io.transcribe(audio.bytes);
 const text=typeof r.text==='string'?r.text.trim():'';if(!text)throw Error('未识别到清晰语音，请靠近麦克风重试');if(text.length>20000)throw Error('识别内容过长，请分段输入');
 await io.log(r,Date.now()-start);return {text,duration_ms:Number.isFinite(r.duration_ms)?r.duration_ms:audio.durationMs};
}

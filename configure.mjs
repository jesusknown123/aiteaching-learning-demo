import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'.runtime');fs.mkdirSync(dir,{recursive:true,mode:0o700});
console.log('等待输入服务端密钥（不回显）');let key='';for await(const chunk of process.stdin){key+=chunk;if(key.includes('\n'))break}
key=key.trim();if(!key.startsWith('sk-'))throw Error('密钥格式不正确');fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({baseUrl:'https://api.deepseek.com',model:'deepseek-flash',apiKey:key}),{mode:0o600});console.log('服务端配置已保存，密钥未输出');

import fs from 'node:fs';

const schema = '';
const vendor = {
  'fflate.js': 'fflate/esm/browser.js',
  'pdf.mjs': 'pdfjs-dist/build/pdf.min.mjs',
  'pdf.worker.mjs': 'pdfjs-dist/build/pdf.worker.min.mjs',
  'pdf.renderer.mjs': 'pdfjs-dist/build/pdf.renderer.min.mjs',
  'fflate-LICENSE.txt': 'fflate/LICENSE',
  'pdfjs-LICENSE.txt': 'pdfjs-dist/LICENSE',
};

fs.mkdirSync('public/vendor', { recursive: true });
for (const dir of ['cmaps', 'standard_fonts']) {
  fs.cpSync(`node_modules/pdfjs-dist/${dir}`, `public/vendor/${dir}`, { recursive: true });
}
for (const [name, source] of Object.entries(vendor)) {
  fs.copyFileSync(`node_modules/${source}`, `public/vendor/${name}`);
}

const vendorFiles = fs.readdirSync('public/vendor', { recursive: true })
  .filter(file => fs.statSync(`public/vendor/${file}`).isFile())
  .map(file => `vendor/${file}`);
const assetFiles = [
  'index.html', 'app.js', 'style.css', 'tokens.css', 'graph-app.js', 'graph.js', 'graph.css',
  'workflow.js', 'workflow.css', 'dashboard.js', 'dashboard.css', 'classroom.js', 'classroom.css',
  'classroom-core.js', 'lesson-prep.js', 'lesson-prep.css', 'preparation-files.js',
  'preparation-core.js', 'voice-input.js', 'voice-input.css', 'exam-report.js', 'exam-report.css',
  'curriculum.cypher',
];
for (const file of ['demo/exam-case.json', 'demo/exam-case.jpg']) {
  if (fs.existsSync(`public/${file}`)) assetFiles.push(file);
}

const assets = Object.fromEntries([...assetFiles, ...vendorFiles].map(file => {
  const binary = !/\.(html|js|mjs|css|txt|cypher|json)$/.test(file);
  return [`/${file}`, {
    body: fs.readFileSync(`public/${file}`, binary ? 'base64' : 'utf8'),
    binary,
    type: file.endsWith('html') ? 'text/html;charset=utf-8'
      : /\.m?js$/.test(file) ? 'text/javascript;charset=utf-8'
      : file.endsWith('css') ? 'text/css;charset=utf-8'
      : file.endsWith('.json') ? 'application/json;charset=utf-8'
      : file.endsWith('.jpg') ? 'image/jpeg'
      : file.endsWith('.pdf') ? 'application/pdf'
      : binary ? 'application/octet-stream' : 'text/plain;charset=utf-8',
  }];
}));

let client = assets['/app.js'].body;
client = client
  .replace('密钥保存在本机服务端，不会随网页发给客户。当前为单机构共享Demo，角色切换用于演示。', '模型由服务端安全连接。当前为机构共享演示空间，角色切换用于体验。')
  .replace('<div class="actions"><button id="saveConfig" class="primary">保存连接设置</button><button id="checkModels">检查可用模型</button></div>', '<div class="actions"><button id="checkModels">查看接入模型</button></div>')
  .replace('<label class="field" for="apiKey">API密钥 ${cfg.configured?\'（已配置，留空保持）\':\'\'}</label><input id="apiKey" type="password" autocomplete="off" placeholder="仅在需要更换时填写">', '')
  .replace('id="baseUrl"', 'id="baseUrl" readonly')
  .replace('id="model"', 'id="model" readonly');
assets['/app.js'].body = client;

const strip = source => source.replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
const seedFiles = [
  'curriculum.mjs', 'exam-report.mjs', 'learning.mjs', 'seed.mjs', 'api-learning.mjs',
  'public/classroom-core.js', 'classroom.mjs', 'public/preparation-core.js', 'lesson-prep.mjs',
  'voice-service.mjs',
];
const seed = seedFiles.map(file => strip(fs.readFileSync(file, 'utf8'))).join('\n');
const worker = `const assets=${JSON.stringify(assets)};\n${seed}\n${schema}\n${fs.readFileSync('worker/template.mjs', 'utf8')}`;
fs.mkdirSync('dist/server', { recursive: true });
fs.mkdirSync('dist/.openai', { recursive: true });
fs.writeFileSync('dist/server/index.js', worker);
if (fs.existsSync('.openai/hosting.json')) {
  fs.copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
}
console.log('Worker build ready');

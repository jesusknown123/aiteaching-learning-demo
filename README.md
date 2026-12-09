# 知学 · AiTeaching 学习系统 Demo

面向教育机构的学生学习与教师备课演示项目，围绕高中数学、物理展示 AI 辅助作业诊断、知识点学习、学情记录和课堂备课流程。项目目前是单机构演示原型，适合体验和二次开发，不是可直接用于真实学生数据的正式教学平台。

## 演示入口

本地启动后访问 `http://127.0.0.1:4317`：

- 学生端：`/student?student=jia`，也可将学生 ID 换成 `yi` 或 `bing`。
- 教师工作台：`/teacher`。
- 备课中心：`/teacher?view=prep`。
- 原始工作台：`/`。

学生档案和身份均为模拟数据；不同身份用于演示页面流程，不代表正式账号系统。

## 功能概览

### 学生学习端

- 上传作业图片、TXT、语音或文字，核对识别内容后提交 AI 诊断。
- 查看个人知识点状态、错题记录和自学路线。
- 根据学习内容生成讲解、例题、练习和复测，并记录提交结果。
- 按当前学生和学科进行 AI 学习问答。
- 查看试卷分析演示报告。

### 教师工作台

- 查看模拟学生及数学、物理学习档案。
- 查看教材知识点关系图，并按章节筛选、搜索和调整视图。
- 选择学生创建课程，生成课堂流程、例题、练习和课后任务。
- 使用备课中心上传或填写教案，生成结合班级学情的改进建议。
- 保存、载入并导出课堂和备课记录。

AI 输出用于辅助教学，知识点判断和识别结果需要教师或学生核对。系统不承诺自动诊断完全准确。

## 本地运行

需要 Node.js 22 或更高版本。

```sh
npm ci
node build.mjs
cp .env.example .env
```

编辑 `.env`，填入自己的服务端模型密钥：

```dotenv
DEEPSEEK_API_KEY=替换为你自己的密钥
HOST=127.0.0.1
PORT=4317
```

启动服务：

```sh
node --env-file=.env server.mjs
```

如果不配置模型密钥，页面仍可打开，但需要模型的功能不可用。密钥只放在本机 `.env` 或本机运行配置中；不要写入前端代码、截图、提交记录或公开仓库。`.env`、`.runtime/` 和生成目录均已加入忽略规则。线上部署时请通过服务器密钥或环境变量配置密钥，不要把密钥打包进网页文件。

## 可选：Neo4j 知识图谱

默认可从内置 JSON 知识图谱读取课程结构。若要体验 Neo4j，可按以下步骤启动：

```sh
cp .env.neo4j.example .env.neo4j
# 修改 .env.neo4j 中的密码，并确保两处密码一致
docker compose --project-name xuexi-knowledge --env-file .env.neo4j -f compose.neo4j.yaml up -d
node --env-file=.env.neo4j neo4j/import.mjs
```

然后同时加载两个环境文件启动：

```sh
node --env-file=.env --env-file=.env.neo4j server.mjs
```

## 项目结构

| 路径 | 用途 |
|---|---|
| `server.mjs` | 本地 Node.js 服务和 API |
| `learning.mjs`、`api-learning.mjs` | 学习记录、诊断和学生学习流程 |
| `classroom.mjs`、`lesson-prep.mjs` | 教师课堂和备课流程 |
| `public/` | 学生端、教师端及静态资源 |
| `neo4j/` | 可选图谱导入与查询脚本 |
| `worker/template.mjs`、`build.mjs` | Worker 版本模板和构建脚本 |

## 数据与安全边界

- 这是共享的模拟演示，不包含正式登录、机构租户隔离或真实学生权限系统。不要上传真实学生姓名、成绩、错题、录音或其他个人信息。
- 使用 AI 功能时，相关作业内容会发送到你配置的模型服务商。部署前应确认服务商的数据处理方式，并自行配置访问控制、日志、保留期限和监护人同意流程。
- 本机学习记录、课程和备课数据存放在 `.runtime/`。公开源码不包含该目录中的本地记录、缓存教材文件或密钥。
- `deployment/`、`.openai/`、`.hallmark/` 和 `dist/` 属于部署或生成文件，不属于公开源码。

## 许可

本仓库原创代码以 MIT License 发布。`node build.mjs` 会从 npm 依赖生成 `public/vendor/` 和 Worker 构建文件；生成的 PDF.js、fflate 及字体继续遵循各自的许可证和版权声明，MIT 许可不替代这些第三方许可。


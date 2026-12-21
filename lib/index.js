/**
 * English Workbench · DSH 插件（Host 半边，工具形态）
 *
 * 设计契约（照抄本机已验证的 dsh-xiaozhi-tutor）：
 *  - 纯 ESM、零构建：入口 lib/index.js，DSH 直接加载
 *  - 只 peer-depend @deepseek-ai/schemastery（DSH 宿主已提供），不 import dsh-tools/cordis
 *  - 工具用原始对象注册：ctx.tools.register({ name, description, parameters, output, execute })
 *  - 引擎是本地规则（lib/engine.mjs，由 scripts/build-dsh-plugin.sh 用 esbuild 打包自 src/lib/engine）
 *  - 全程 0 次模型调用：不消耗任何一方的 Token；将来接真模型走 ctx.llm（用户自己账号）
 */
import z from '@deepseek-ai/schemastery'
import { BASE as PANEL_BASE, createHandler as createPanelHandler } from './page.js'
import {
  analyseSentence,
  textStats,
  generateQuiz,
  gradeIeltsWriting,
  findIntent,
  INTENTS,
} from './engine.mjs'

/** Cordis 插件名；加载器行 id 与此一致（见 cordis.patch.yml） */
export const name = 'english-workbench'

/** 注册工具依赖 tools 服务；侧栏页面依赖 webServer */
export const inject = ['tools', 'webServer']

export const Config = z.object({
  workbenchUrl: z
    .string()
    .default('')
    .description('English Workbench 产品界面托管地址，例如 https://xxx.vercel.app；留空则 open 工具提示未配置'),
})

const text = (value) => [{ type: 'text', text: typeof value === 'string' ? value : String(value ?? '') }]
const strOut = { schema: { type: 'string' }, render: (_a, v) => text(v) }

/* ---------------- 格式化 ---------------- */

function fmtExplain(a) {
  const lines = [`主干：${a.skeleton}`]
  if (Array.isArray(a.clauses) && a.clauses.length) {
    lines.push('分句：')
    a.clauses.forEach((c, i) => lines.push(`  ${i + 1}. [${c.role}] ${c.text}${c.marker ? `（标记：${c.marker}）` : ''}`))
  }
  if (Array.isArray(a.notes) && a.notes.length) {
    lines.push('要点：')
    a.notes.forEach((n) => lines.push(`  - ${n.label}：${n.text}`))
  }
  lines.push(`词数：${a.words} · 层级：${a.layer}`)
  return lines.join('\n')
}

function fmtQuiz(questions, title) {
  if (!questions.length) return `「${title}」正文太短，无法生成有质量的题目。请提供更完整的段落（至少几句长句）。`
  const out = [`已为「${title}」生成 ${questions.length} 道理解题：`, '']
  questions.forEach((q, i) => {
    out.push(`Q${i + 1}（${q.kind}）${q.prompt}`)
    q.options.forEach((opt, j) => out.push(`  ${String.fromCharCode(65 + j)}. ${opt}`))
    out.push(`  答案：${q.answer}`)
    if (q.evidence) out.push(`  依据：${q.evidence}`)
    if (q.explanation) out.push(`  解析：${q.explanation}`)
    out.push('')
  })
  return out.join('\n')
}

function fmtWriting(g, task) {
  const taskLabel = task === 'task1' ? 'Task 1（图表）' : 'Task 2（议论文）'
  const out = [`雅思写作评分（${taskLabel}）：总分 ${g.band} 分，共 ${g.wordCount} 词，${g.paragraphs} 段`, '']
  g.criteria.forEach((c) => out.push(`  ${c.label}（${c.key}）：${c.band} 分 — ${c.comment}`))
  if (Array.isArray(g.notes) && g.notes.length) {
    out.push('', '具体问题：')
    g.notes.forEach((n, i) => out.push(`  ${i + 1}. [${n.tag}] ${n.title}${n.before ? `「${n.before}」→「${n.after}」` : ''}`))
  }
  if (Array.isArray(g.markers) && g.markers.length) out.push(`衔接标记：${g.markers.join('、')}`)
  return out.join('\n')
}

function fmtIntent(entry, query) {
  const out = [`意图识别为「${entry.intent}」，三种语域的英文表达：`, '']
  entry.variants.forEach((v) => {
    const reg = { daily: '日常口语', formal: '正式书面', negotiation: '谈判/商务' }[v.register]
    out.push(`【${reg}】${v.en}`)
    out.push(`  说明：${v.note}`)
  })
  return out.join('\n')
}

function listIntents() {
  return '没有匹配到具体商务意图。可选的意图有：\n' + INTENTS.map((e) => `  - ${e.intent}`).join('\n')
}

/* ---------------- 工具定义 ---------------- */

const tools = [
  {
    name: 'english_explain',
    description:
      '拆解一句英文长句：切分成分、标注连词/从句角色、指出被动/名词化等难点，并给出主干。' +
      '用户想把某句英文看懂、问「这句话怎么拆」时调用。只做本地规则分析，不调用模型。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['sentence'],
      properties: {
        sentence: { type: 'string', description: '要拆解的英文句子原文' },
      },
    },
    output: strOut,
    async execute(args) {
      const s = args && typeof args.sentence === 'string' ? args.sentence.trim() : ''
      if (!s) throw new Error('sentence 不能为空：请给出要拆解的英文句子。')
      return fmtExplain(analyseSentence(s))
    },
  },
  {
    name: 'english_quiz',
    description:
      '根据一段英文正文生成理解测验题（语境词汇、数字细节、连接词语用等），带答案、依据与解析。' +
      '用户想「读完后自测」或「给一段材料出题」时调用。只做本地规则，不调用模型。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['text'],
      properties: {
        text: { type: 'string', description: '英文正文原文（至少几段）' },
        title: { type: 'string', description: '材料标题，用于稳定出题与展示（可选）' },
      },
    },
    output: strOut,
    async execute(args) {
      const t = args && typeof args.text === 'string' ? args.text.trim() : ''
      if (!t) throw new Error('text 不能为空：请给出要出题的英文正文。')
      const title = args && typeof args.title === 'string' ? args.title.trim() : 'Untitled'
      return fmtQuiz(generateQuiz(t, title), title)
    },
  },
  {
    name: 'english_writing_score',
    description:
      '按雅思四维（TR/CC/LR/GRA）给一篇英文写作打分，返回总分、各维度分与具体修改建议。' +
      '用户写完作文想估分、问「这篇能得几分」时调用。只做本地规则，不调用模型。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['text'],
      properties: {
        text: { type: 'string', description: '待评分的英文作文原文' },
        task: { type: 'string', enum: ['task1', 'task2'], description: 'Task 1（图表题）还是 Task 2（议论文）' },
        promptKeywords: { type: 'array', items: { type: 'string' }, description: '题目关键词，用于核对是否扣题（可选）' },
      },
    },
    output: strOut,
    async execute(args) {
      const t = args && typeof args.text === 'string' ? args.text.trim() : ''
      if (!t) throw new Error('text 不能为空：请给出待评分的英文作文。')
      const task = args && args.task === 'task1' ? 'task1' : 'task2'
      const kw = args && Array.isArray(args.promptKeywords) ? args.promptKeywords.filter((x) => typeof x === 'string') : []
      return fmtWriting(gradeIeltsWriting(t, task, kw), task)
    },
  },
  {
    name: 'english_business_upgrade',
    description:
      '把一句中文商务意图（如「拒绝降价但保留合作」「说明延期并给新时间」）转成三种语域的英文表达：日常口语 / 正式书面 / 谈判商务。' +
      '用户说「帮我用商务英语怎么说」时调用。只做本地规则，不调用模型。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['text'],
      properties: {
        text: { type: 'string', description: '中文商务意图描述，例如「拒绝降价但保留合作」' },
      },
    },
    output: strOut,
    async execute(args) {
      const t = args && typeof args.text === 'string' ? args.text.trim() : ''
      if (!t) throw new Error('text 不能为空：请描述你的中文商务意图。')
      const entry = findIntent(t)
      return entry ? fmtIntent(entry) : listIntents()
    },
  },
]

/** @param {import('@deepseek-ai/cordis').Context} ctx */
export function apply(ctx, config) {
  for (const tool of tools) {
    ctx.effect(() => ctx.tools.register(tool))
  }

  // 入口工具：读取插件配置里的 workbenchUrl（关闭在 apply 作用域，避免 this 绑定问题）
  const workbenchUrl = (config?.workbenchUrl || '').trim()
  ctx.effect(() =>
    ctx.tools.register({
      name: 'open_english_workbench',
      description:
        '给出 English Workbench 产品界面的打开地址（在插件配置 workbenchUrl 里填托管地址）。' +
        '用户想「打开英语学习工作台 / 进入工作台」时调用。',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: strOut,
      async execute() {
        return workbenchUrl
          ? `English Workbench：${workbenchUrl}`
          : '尚未配置 workbenchUrl。请在工作台插件配置里填写产品界面托管地址（如 https://xxx.vercel.app）。'
      },
    }),
  )

  // 左侧栏页面：/english-workbench/ 由 Host 直接提供单文件工作台
  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: PANEL_BASE,
      handler: createPanelHandler(),
    }),
  )
}

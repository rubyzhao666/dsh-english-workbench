// 构建入口：把本地引擎的四个能力打包成单个 ESM，供 lib/index.js 引用。
// 由 scripts/build-dsh-plugin.sh 用 esbuild 打包，输出 lib/engine.mjs。
export { analyseSentence, textStats } from '../../src/lib/engine/explain'
export { generateQuiz } from '../../src/lib/engine/quiz'
export { gradeIeltsWriting } from '../../src/lib/engine/writing'
export { findIntent, INTENTS } from '../../src/lib/engine/expression'

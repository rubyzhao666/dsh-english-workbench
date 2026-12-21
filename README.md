# AI原生英语学习台

AI原生英语学习台 是「AI 原生英语学习工作台」的 DeepSeek Harness 插件：左侧栏有一个完整的英语学习工作台（3D 阅读书架 / 听力与口语训练 / 艾宾浩斯复习），对话里还把工作台的**本地规则引擎**（`src/lib/engine/`）暴露为 5 个 agent 可调用的工具。全部能力本地计算，**零模型调用、零 Token 消耗**。

## 提供的工具

| 工具 | 能力 | 引擎 |
|---|---|---|
| `english_explain` | 长句拆解：切分成分、标注连词/从句角色、指出被动/名词化 | `engine/explain.ts` |
| `english_quiz` | 从一段英文正文生成理解题（带答案/依据/解析） | `engine/quiz.ts` |
| `english_writing_score` | 雅思四维（TR/CC/LR/GRA）评分 + 具体修改建议 | `engine/writing.ts` |
| `english_business_upgrade` | 中文商务意图 → 三种语域英文（日常/正式/谈判） | `engine/expression.ts` |
| `open_english_workbench` | 返回产品界面托管地址（配置 `workbenchUrl`） | — |

## 为什么零消耗

这些工具是**纯本地规则引擎**，不发任何模型请求。用户装了这个插件，调用工具时消耗的是 DSH 本地的 CPU，不是任何人的 API Token。

将来要接真模型时：在工具内做分叉——用户配了自己的 key / DSH 账号（`ctx.llm`）就走模型，否则回退本地引擎。**插件永远不当中转、不用开发者的 key。**

## 配置

| 字段 | 默认 | 说明 |
|---|---|---|
| `workbenchUrl` | `''` | 产品界面托管地址，如 `https://xxx.vercel.app`。填了之后 `open_english_workbench` 才返回地址。 |

## 构建

插件里的 `lib/engine.mjs` 由 `scripts/build-dsh-plugin.sh` 用 esbuild 从 `src/lib/engine/` 打包生成：

```bash
./scripts/build-dsh-plugin.sh
```

## 安装

把本目录安装为本地 bundle：

```
Plugins > Add plugin > 选择 dsh-plugin/dsh-english-workbench 目录
```

或通过 `plugin_manager install_bundle`（需 Full access）。

## 发布到插件市场

本仓库推送到 GitHub（`github:rubyzhao666/dsh-english-workbench`），再在你的插件索引里加一条 source 即可；步骤见项目 README。

## 左侧栏工作台

装好并重启一次 DSH 后，左侧栏会出现 **AI原生英语学习台** 入口（黑胶图标）。点击进入，Host 会直接提供工作台单文件页面 `/english-workbench/`：3D 阅读书架（英文名著 / AI 前沿资讯 / 雅思与商务阅读，共 50 篇）、听力与口语训练室、艾宾浩斯复习计划。

- 页面是纯前端（HashRouter + localStorage），不依赖任何外部资源
- AI 功能（阅读总结 / 听力诊断 / 口语点评 / 多轮陪练）在应用内「设置 → AI 引擎」填自己的 Key 后解锁，消耗自己的 Token；不配 Key 全部本地规则可用

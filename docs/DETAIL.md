# AI原生英语学习台

AI原生英语学习台 把「AI 原生英语学习工作台」接进 DeepSeek Harness：左侧栏提供完整学习台（3D 阅读书架 / 听力口语 / 艾宾浩斯复习），对话里提供五个零消耗的本地工具：

- `english_explain` — 拆解英文长句（成分、连词角色、被动/名词化、主干）
- `english_quiz` — 从正文生成阅读理解题，带答案、依据、解析
- `english_writing_score` — 雅思四维评分（TR / CC / LR / GRA）+ 修改建议
- `english_business_upgrade` — 中文商务意图 → 日常 / 正式 / 谈判三种英文
- `open_english_workbench` — 返回产品界面托管地址（配置 `workbenchUrl`）

## 与产品的关系

这些工具是产品里 `src/lib/engine/` 九个本地规则模块的子集，逻辑完全一致、同源。工具版适合「在对话里让 agent 帮你拆句子、出题、估分、改商务表达」；产品版（React 界面）适合「完整的今日学习中心 / 听力 / 口语 / 商务 / 雅思 / 知识库」体验。

## 零 Token 说明

所有工具都是**本地规则计算**，不发任何模型请求，因此不消耗任何一方的 API Token。将来若接真模型，走用户自己的 DSH 账号（`ctx.llm`），插件不当中转。

## 配置

- `workbenchUrl`：产品界面托管地址（可选）。填写后 `open_english_workbench` 返回该地址。

## 示例

> 用户：这句话怎么拆？"Even though the market recovered, the company held back its spending."
>
> agent 调用 `english_explain` → 返回主干 + 分句（让步 + 主句）+ 被动/名词化要点。

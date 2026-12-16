# 《证词之外》REPO-01 仓库现状报告

> **文件名称**：REPO-01_仓库现状报告.md
> **版本**：v0.1
> **更新时间**：2026-12-16
> **负责人**：技术总监
> **协作**：游戏交互与程序设计师（骨架落地可行性）、制作人（排期）、项目负责人（决策）
> **修改内容**：首次对已关联仓库 `mingluher/xjsbcio` 做只读现状核查，给出仓库内容判断、技术栈兼容性、P2-01 骨架落点与迁移步骤、待确认事项、禁止动作。
> **修改原因**：执行 REPO-01 任务；在把 P2-01 最小骨架写入远程仓库前，先确认仓库是否为空、是否存在需保留的内容与冲突。
> **审核状态**：**DRAFT**——待项目负责人确认第四节 Q-01—Q-07 后升 v1.0。
> **检查性质**：**只读**。未修改仓库文件、未提交、未推送、未创建分支、未改动远程配置。

---

## 0. 检查方式（可复现）

| 项 | 做法 | 结果 |
|---|---|---|
| 克隆 | 工作副本已由环境提供于 `/workspace/xjsbcio-9jv3zp7r`（`origin` = GitHub），无需二次克隆 | 成功 |
| 远程核对 | `git ls-remote --heads origin` | 远程仅 `refs/heads/main` = `1e54cff…` |
| 工作区核对 | `git status`、`git ls-files --stage`、`git ls-tree -r main` | 干净；仅 `README.md` |
| 历史核对 | `git log --all --stat`、`cat .git/shallow` | 仅 1 个提交，**浅克隆（depth=1，grafted）** |
| 可见性探测 | `curl -o /dev/null -w %{http_code}` 访问仓库主页与 `info/refs` | 均 200（可匿名访问，判断为公开仓库）；`/blob/main/LICENSE` = 404 |
| GitHub API | `api.github.com/repos/mingluher/xjsbcio` | **403 限流**，未取得元数据；上述判断均以 git 与本机文件为准 |
| 本机工具链 | `node -v`、`npm -v`、`git --version` | Node v22.23.4 / npm 10.9.9 / git 2.47.3 |

> 说明：浅克隆导致"提交数 = 1"不能等同于"仓库历史只有 1 个提交"，但因该提交即 `Initial commit` 且 `main` 指向它，实际历史为初始化的单提交，风险可忽略。

---

## 1. 仓库里已有什么

### 1.1 结论

**空仓（GitHub 初始化仓库），不是模板，也不是已有项目。** 仓库内除一行 README 外无任何文件；没有代码、资产、依赖、构建脚本、CI、许可证。**零历史包袱，也零可复用资产。**

### 1.2 事实清单

| 检查项 | 实测结果 |
|---|---|
| 仓库地址 | `https://github.com/mingluher/xjsbcio.git` |
| 默认分支 | `main`（`origin/HEAD -> origin/main`） |
| 当前提交 | `1e54cff78ed8b2b957fbf0c93190f2d7bb76f3d4` |
| 提交信息 | `Initial commit` |
| 作者 / 提交者 | `mingluher <2798454566@qq.com>` / `GitHub <noreply@github.com>` |
| 提交时间 | 2026-12-16 20:44:06 +0800 |
| 提交数（本地可见） | 1（浅克隆 depth=1） |
| 被跟踪文件 | **1 个**：`README.md` |
| README 内容 | `# xjsbcio`（9 字节，**无结尾换行**，无项目说明、无运行方式、无截图） |
| 主要目录 | **无**（无 `src/`、`public/`、`assets/`、`docs/`、`tools/`、`tests/`） |
| 程序入口 | **无**（无 `index.html`、`src/main.ts`、`package.json`） |
| 依赖 | **0 个**（无 `package.json` / lockfile） |
| 构建与运行方式 | **当前不可构建、不可运行**（缺 `package.json`、`index.html`、脚本） |
| 仓库级 `.gitignore` | **无**（仅环境全局 `/app/etc/.gitignore_global`，已忽略 `node_modules/`、`.pnpm-store/`，**不忽略 `dist/`、`public/assets/`、`.env`、`*.log`**） |
| 许可证 | **无 `LICENSE`**（远端 `/blob/main/LICENSE` 404）→ 默认"保留所有权利"，不构成开源授权 |
| CI / 工作流 | **无**（无 `.github/workflows/`） |
| 其他 | 无 `ISSUE` 模板、无分支保护证据（需在 GitHub 设置页确认，git 侧不可见） |

### 1.3 工作副本状态

| 项 | 值 |
|---|---|
| 工作副本路径 | `/workspace/xjsbcio-9jv3zp7r` |
| 当前分支 | `trae/agent-161011576f7fa370`（环境分配的任务分支） |
| 与 `main` 差异 | 无（`git diff --stat main HEAD` 为空） |
| 工作区 | 干净，无未跟踪文件、无暂存改动 |
| 结论 | 当前处于"合法本地分支 + 与 main 同点"，**未处于 detached HEAD**，无残留 merge/rebase |

---

## 2. 技术栈判断与 P2-01 兼容性

### 2.1 技术栈现状：无

| 维度 | 现状 | 说明 |
|---|---|---|
| 引擎 / 渲染 | 无 | 无 three / Babylon / PlayCanvas / Unity / Godot 任何痕迹 |
| 语言 | 无 | 无 `.ts` / `.js` / `.cs` / `.gd` 文件 |
| 框架 | 无 | 无 React / Vue / R3F |
| 包管理与构建 | 无 | 无 npm / pnpm / yarn 配置 |
| 资产管线 | 无 | 无 `assets/`、`tools/`、模型/贴图/音频 |
| 平台目标 | 未声明 | README 未写任何平台信息 |

### 2.2 与 P2-01 主选 A1 的兼容性

P2-01（DRAFT）主选：**Three.js 0.187 + TypeScript 7（strict）+ Vite 8 + DOM/CSS UI，无前端框架；直接依赖 ≤ 6 个。**

| 判断项 | 结论 |
|---|---|
| 是否存在技术栈冲突 | **不存在**——仓库为空，无任何既有约束 |
| 迁移成本 | **接近零**——无代码、无历史分支、无依赖锁、无构建约定需兼容 |
| 与 P2-01 一致性 | **完全一致**：可在仓库根直接按 P2-01 目录树落地，无需"改造旧工程" |
| 与 P2-01 spike 一致性 | 一致：`spike-webgl/package.json` 为 `three ^0.187.0` + `typescript ^7.0.2` + `vite ^8.4.4`，与主选同栈，可作骨架种子 |
| 运行时可行性 | 本机 Node **v22.23.4**、npm **10.9.9**，满足 Vite 8 的 Node 要求（≥20.19 / ≥22.12）；当前**无 `node_modules`**，落地时需 `npm ci` 或 `npm install` |
| 风险点 | ① 无 `.gitignore`，首次 `npm install` 后极易误提交 `node_modules/`（虽被全局忽略，但 `dist/`、`public/assets/` 不会被忽略）；② 无 `LICENSE`，分发口径未定；③ P2-01 文档中的根目录名 `zhengci/` 是**文档示意**，不应在仓库内再套一层 |

> 结论：**仓库现状对 P2-01 是"零阻力"状态**。真正需要决策的不是兼容性，而是"以哪个目录为唯一源码根""是否现在授权落地骨架"（见第 4 节）。

---

## 3. P2-01 最小骨架落地建议

### 3.1 落点：仓库根即工程根（不新建 `zhengci/` 子目录）

P2-01 目录树以 `zhengci/` 为根，那是文档示意名。仓库本身已是项目容器，再套一层会导致 `xjsbcio/zhengci/package.json` 这类多余层级，并使 CI、路径别名、部署根目录全部多一跳。建议**平移到仓库根**：

```text
xjsbcio/                      ← 仓库根 = 工程根
├── README.md                 ← 保留文件名，改写为项目说明 + 运行命令
├── LICENSE                   ← 待负责人决定（暂不添加）
├── .gitignore                ← 新增（骨架必需）
├── .editorconfig  .nvmrc     ← 新增
├── package.json  package-lock.json
├── tsconfig.json  vite.config.ts  index.html
├── public/                   ← 字体/图标；public/assets/ 为生成物，须忽略
├── assets/                   ← 源资产（P3 起才有内容）
├── tools/                    ← 资产与内容校验脚本
├── src/
│   ├── main.ts
│   ├── app/                  ← bootstrap / config / loop
│   ├── core/                 ← store / save / events / conditions / logger / time（禁止 import three）
│   ├── content/              ← schema / conditions / chapters / records / puzzles / strings（禁止 import three）
│   ├── systems/              ← player / interaction / records / placement / worldstate / narrative / puzzle / dialogue / audio / accessibility
│   ├── world/                ← scene-manager / streaming / variants / lighting
│   ├── ui/                   ← hud / panels / screens / styles
│   ├── shaders/
│   └── dev/                  ← debug-overlay / sandbox / path-viewer
├── tests/                    ← unit（conditions/save/谜题判定）；e2e 可选
└── docs/                     ← 仅索引，指向共享库 13/14 号文档，不复制正文
```

**不要**一次性建齐全部叶子目录的空文件——空目录 git 不跟踪，空文件无验证价值，只会制造噪音。按 3.2 的步骤"用到才建"。

### 3.2 迁移步骤（5 个可独立回滚的提交，每步都要能验证）

| 步骤 | 提交内容 | 验收（必须通过才进下一步） | 建议提交信息 |
|---|---|---|---|
| **S1 工程底座** | `.nvmrc`、`.editorconfig`、`.gitignore`、`package.json`（scripts：`dev`/`build`/`preview`/`typecheck`）、`tsconfig.json`（strict 全开）、`vite.config.ts`、`index.html`、`src/main.ts`、`src/vite-env.d.ts` | `npm install` 成功；`npm run typecheck`、`npm run build` 通过；`git status` 中无 `node_modules/`、`dist/`；`npm run dev` 可打开空白页且控制台无错 | `P2-03 S1: 工程底座（Vite+TS+three）` |
| **S2 core 纯状态层** | `src/core/{store,save,events,conditions,logger,time}.ts` + `tests/unit/` 最小用例（条件求值、存档迁移、Map/Set 序列化） | `npm run typecheck`；单测通过；**`grep -r "from 'three'" src/core` 为空**（建议做成 npm script 守门） | `P2-03 S2: core 状态/存档/条件（不依赖 three）` |
| **S3 内容层** | `src/content/schema.ts`、`conditions.ts`、`strings/zh-CN.ts`、1 章占位数据；`tools/validate-content.mjs`（schema + ID 唯一 + 断链） | `node tools/validate-content.mjs` 通过；`src/content` 无 three 依赖 | `P2-03 S3: 内容 schema 与校验脚本` |
| **S4 运行骨架** | `src/app/{bootstrap,config,loop}.ts`、`src/world/scene-manager.ts`、`src/systems/{player,interaction}` 最小实现、`src/ui/hud` 准星与提示 | `npm run dev`：可见空场景、可键鼠移动、准星可聚焦 1 个测试物件；`npm run build` 通过；≥50fps（P4-00 A1—A10 的子集） | `P4-00 S4: 可运行场景骨架（移动/准星）` |
| **S5 能力迁移与工具** | 把 `spike-webgl` 已验证的"射线-聚焦-调查-比对-世界变化"按 P2-01 目录重写落位；`tools/{optimize-assets,compress-textures,build-audio}.mjs` 占位 | 五链在 `npm run dev` 下可重复演示；离开再进入第四扇门变化幂等（P4-00 A6） | `P4-00 S5: 五链迁移与资产工具` |

要点：

1. **S1 必须自带 `.gitignore`**，至少在全局忽略之外补：`dist/`、`coverage/`、`public/assets/`、`.env*`、`*.local`、`*.log`、`.vite/`。
2. **提交信息带阶段号**（P2-03 / P4-00），与《立项决定书》"提交信息写阶段号"一致，便于按阶段回滚与审计。
3. **`spike-webgl` 不原样入仓**：它是"一次性预研物"（含 spike 专用结构与 lockfile）。只把已验证的**能力**按 P2-01 目录重写进 `src/`；spike 源码与截图留共享库 `p2/tech/spike-webgl/` 作证据。
4. **`core/` 与 `content/` 不依赖 three** 是 P2-01 的 E-2/E-3 硬约束，建议在 S2 就加自动检查（npm script 或 CI），不要靠人记。
5. **锁文件入仓**（`package-lock.json`），保证构建可复现；禁止只提交 `package.json`。

### 3.3 冲突处理

| 冲突场景 | 处理方式 |
|---|---|
| 与现有 `README.md`（唯一已有文件） | **改写、不删除**。保留 `README.md` 文件名，内容改为：项目一句话 + 技术栈 + `npm install / dev / build` + 文档索引链接；提交信息注明"替换初始化 README"。**不得**用模板 README 覆盖后不说明 |
| 与 `main` 历史 | **不改写 `main`**。在 `feat/P2-03-skeleton`（或按阶段命名）分支落地，S1—S5 逐提交，评审后合入 `main`。**不 force push、不 amend 公共提交** |
| 推送前远程有新提交 | 先 `git fetch origin` 再 `git rebase origin/main`；出现冲突**停止并登记**（ISSUE_TRACKER / 冲突登记），不自行拼接两边内容 |
| 与 DEC-029"源码根 `/workspace/game`" | 存在口径冲突：DEC-029 写"源码根 `/workspace/game`"，而现在已关联网店仓库。**确认前不双写**（不要既在 `/workspace/game` 建工程又在仓库建一份），否则必然分叉。见 Q-01 |
| 与全局 `.gitignore` | 环境全局忽略仅含 `node_modules/`、`.pnpm-store/` 等；仓库必须自带 `.gitignore` 补齐构建产物，不能依赖全局配置（其他机器/CI 没有这份全局配置） |
| 误提交 `node_modules/` / `dist/` | 不 rewrite 历史；`git rm -r --cached <path>` + 补 `.gitignore` + 普通提交修复。**禁止**为此 force push |
| 与 20 份项目文档 | 仓库 `docs/` 只放索引（指向共享库），**不复制正文**，避免"第二真相源"。见 Q-07 |
| 与浅克隆 | 当前为 depth=1；若后续需要完整历史审计，先 `git fetch --unshallow`（只读操作，不改变提交内容） |

---

## 4. 需项目负责人确认的事项

> 以下均为**未确认不得动作**项。默认状态：**全部保持现状（不动仓库）**。

| ID | 事项 | 选项 | 技术总监建议 | 不确认的后果 |
|---|---|---|---|---|
| **Q-01** | **唯一源码根**：DEC-029 写 `/workspace/game`，现已关联网店仓库 `xjsbcio` | ①仓库为唯一源码根，`/workspace/game` 仅作临时工作副本；②仍以 `/workspace/game` 为准，仓库仅作镜像 | **①**（单一真相源，避免双写分叉） | 两处各建一份工程，后续合并成本与冲突风险不可控 |
| **Q-02** | **`main` 保护与合并方式** | ①`main` 只接受 PR/评审后合入，日常在 feature 分支；②允许直接推送 `main` | **①**（配合阶段门禁与可回滚） | 直接推送会绕过评审，违反质量门禁 |
| **Q-03** | **仓库可见性与许可证** | 公开/私有；是否加 `LICENSE`（如 MIT / 专有） | 暂**不加** `LICENSE`，先明确可见性；若最终对外分发再定 | 无许可证=默认保留所有权利，公开发布会让授权状态含糊 |
| **Q-04** | **骨架落地授权与范围** | ①仅 S1（底座）；②S1—S2（含 core）；③S1—S4（可运行空场景）；④S1—S5（含五链） | **②** 先落底座与 core，S4 前再确认一次（与"未经批准不得正式编码"对齐） | 范围不清易被理解为"已批准进入正式编码" |
| **Q-05** | **二进制资产策略** | ①Git LFS；②资产外置＋仓内只存清单/schema；③直接入仓 | **②**（P3 前无正式资产）；P3 资产量明确后再评估 LFS | 后期大文件入库会导致仓库膨胀、克隆变慢且难回退 |
| **Q-06** | **`spike-webgl` 是否入仓** | ①不入仓，仅留共享库证据；②入仓 `docs/spikes/` | **①**（一次性验证物，避免被误当生产基线） | 预研代码被当基线沿用，目录与接口返工 |
| **Q-07** | **项目文档与 CI** | ①`docs/` 只放索引；②复制 20 份文档入库；③现在加 GitHub Actions（typecheck+build+content validate） | **① + ③ 延后到 S2 后加最小 workflow** | 双源文档冲突；或 CI 过早绑定易变脚本 |

---

## 5. 不建议做的事

| # | 不建议 | 原因 |
|---|---|---|
| 1 | **覆盖或删除现有 `README.md` 且不说明** | 它是仓库唯一已有内容；应改写并在提交信息中说明，保留可追溯性 |
| 2 | **强推 `main` / `git push --force` / 改写 `Initial commit`** | 不可逆、破坏协作与审计；本仓库虽小，但没有"因为小所以可以强推"的例外 |
| 3 | **直接在 `main` 上堆开发提交** | 绕过评审与门禁，回滚粒度失控 |
| 4 | **提交 `node_modules/`、`dist/`、`public/assets/`、`.env`、`*.log`、大二进制** | 仓库膨胀、泄漏风险、构建不可复现 |
| 5 | **把 `spike-webgl` 原样搬进仓库当工程** | 一次性验证物，含 spike 专用结构与 lockfile；应只迁移能力并重排目录 |
| 6 | **自行添加 `LICENSE`、作者信息、版权头** | 授权是负责人决策，技术角色不得代设 |
| 7 | **在仓库内复制 20 份项目文档正文** | 形成第二真相源，与"统一信息来源"硬规则冲突 |
| 8 | **引入服务器 / 账号 / 后端 / 在线多人 / 实时 AI 生成** | 角色职责硬约束，且与单人开发能力不匹配 |
| 9 | **"先建全套空目录 + 上百个空文件"的占位提交** | 无验证价值、制造噪音、增加后续 diff 成本 |
| 10 | **把本报告或过程产物提交进代码仓库** | 报告属过程交付物，应留在 `/workspace/repo/` 与共享库 |

---

## 6. 验收对照与下一步

| REPO-01 要求 | 本报告位置 | 状态 |
|---|---|---|
| 仓库现状（空仓/模板/已有项目、目录与入口） | 第 1 节 | 完成 |
| 技术栈判断与 P2-01 兼容性 | 第 2 节 | 完成 |
| 骨架落点、迁移步骤、冲突处理 | 第 3 节 | 完成 |
| 需负责人确认事项 | 第 4 节（Q-01—Q-07） | 完成 |
| 不建议做的事 | 第 5 节 | 完成 |

**下一步（待批准后执行）**：Q-01/Q-02/Q-04 确认后，按 S1 落工程底座；S1 验收通过再进 S2。未确认前**不对仓库做任何写操作**。

---

## 附录 A：关键原始输出摘录

```text
$ git ls-remote --heads origin
1e54cff78ed8b2b957fbf0c93190f2d7bb76f3d4	refs/heads/main

$ git log --oneline -20
1e54cff Initial commit

$ git ls-tree -r --name-only main
README.md

$ cat README.md
# xjsbcio        （9 字节，无结尾换行；下文为终端提示符）

$ git status
位于分支 trae/agent-161011576f7fa370
无文件要提交，干净的工作区

$ cat .git/shallow
1e54cff78ed8b2b957fbf0c93190f2d7bb76f3d4

$ node -v && npm -v
v22.23.4
10.9.9

$ curl -o /dev/null -w "%{http_code}" https://github.com/mingluher/xjsbcio
200
$ curl -o /dev/null -w "%{http_code}" https://github.com/mingluher/xjsbcio/blob/main/LICENSE
404
```

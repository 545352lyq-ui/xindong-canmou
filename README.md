# 心动参谋 · Heart Tactician

**一个不教你套路的恋爱参谋。** 把聊天记录整段贴进去，它会逐句还原对方当时在想什么、你那一句会被怎么理解，以及下一次该怎么说。

纯前端、零依赖、不用注册，一个 HTML 文件跑完全部功能。

[![License: MIT](https://img.shields.io/badge/license-MIT-rose)](./LICENSE)
[![Single File](https://img.shields.io/badge/build-single%20file-214KB-8a6a5f)](#快速开始)
[![No Backend](https://img.shields.io/badge/backend-none-8a6a5f)](#数据与隐私)

![封面](./assets/cover.jpg)

## 为什么做这个

市面上的恋爱助手几乎都在卖「一句能发出去的话」。问题是话术是消耗品：这一句发出去了，下一句还是不会。而且同一句话，对不同的人、不同的关系阶段，效果可能完全相反。

这个项目反过来做：不给你句子，给你**判断依据**——对方那句话背后是什么，你这句话在对方耳朵里是什么。会判断了，话术自己就长出来了。

所以它有两个硬规矩：**零条操控话术**（不教打压、不教冷处理、不教「欲擒故纵」），以及**双向解码**（既读对方，也读你自己那句）。

## 功能

| 模块 | 做什么 |
|---|---|
| **对话复盘** | 整段聊天记录贴进来（认「我：」「她：」前缀，认不出也能用），逐句输出：读到的心理活动 + 为什么 + 改写建议。末尾给温度条、消息量对比、一句话总结、「最该改的那一句」 |
| **读单句** | 只读一句话，词典 + 语境双层匹配 21 条常见潜台词 |
| **发前检查** | 发出之前先体检：命中雷区就当场拦下，给分数和改法 |
| **对练室** | 4 种人格 × 3 种处境 × 5 轮，你说一句她回一句，每句打分 + 扣分项 + 示范句。分数低时对方回得更短更慢 |
| **话术工坊** | 18 个真实局面 × 5 种语气（真诚 / 温柔 / 幽默 / 成熟 / 俏皮），可直接改成自己的说话方式 |
| **追爱路线图** | 四个阶段的检查清单，别跳关；顶部「关系温度计」记录每天的打分，用折线看走势 |
| **今日一条** | 每天一条具体的小事 + 连续天数。给「今天为什么打开」一个理由 |
| **她的档案** | 名字、生日、喜好、雷区、近况；聊天时自动带上这些细节 |
| **语音输入** | 9 个输入位都支持说话转文字，说完停顿自动收尾，也能随时切换回打字 |

男生 / 女生两个视角，顶栏一键切换：不是换代词，是换一整套内容库（场景、人格、检查规则、路线图、日课全换）。

女生版问的问题不一样：

- 男生版：我该怎么说？
- 女生版：他到底什么意思？他是不是认真的？我还该不该继续？

## 截图

对话复盘（核心能力）：温度条 + 逐句还原

![对话复盘](./assets/thread.jpg)

对练室：每句打分，扣分项和示范句一起给

![对练室](./assets/practice.jpg)

路线图与关系温度计：把「关系有没有变好」画出来

![路线图](./assets/road.jpg)

语音输入：说话直接成文，说完自动收尾

![语音输入](./assets/voice.jpg)

## 快速开始

```bash
git clone https://github.com/545352lyq-ui/xindong-canmou.git
cd xindong-canmou
```

三种打开方式：

1. **双击 `心动参谋.html`**（或 `index.html`，同一份内容）——零依赖，双击即用。
2. **本地起个服务**（推荐，语音和接口调用在 localhost 下更稳）：
   ```bash
   python -m http.server 8080
   # 打开 http://localhost:8080
   ```
3. **GitHub Pages**：仓库 Settings → Pages → Source 选 `main` 分支 `/root`，几分钟后拿到 https 地址，可直接分享。

### 接自己的大模型（可选）

「AI 军师」默认跑本地规则，不联网也能用。想让它更聪明：右上角「连接模型」，**选一家你手上有的，把 API Key 粘进来就行**——接口地址和模型名已经替你填好，不用去查。

内置这些预设，点一下就自动填好地址和型号：

| 选项 | 型号 | 备注 |
|---|---|---|
| DeepSeek | `deepseek-chat` | 最常用，充值 10 元起 |
| Kimi / Moonshot | `moonshot-v1-8k` | 中文长文强，注册送体验额度 |
| 通义千问 | `qwen-plus` | 阿里云百炼，新用户有免费额度 |
| 智谱 GLM | `glm-4-flash` | 这个型号目前免费 |
| 硅基流动 | `Qwen/Qwen2.5-7B-Instruct` | 一个 Key 通多家，浏览器直连最稳 |
| 其它 / 中转站 | 自填 | 有自己的地址就选这个 |

每个选项下面都有「去 xxx 拿 Key ↗」，直接跳到该平台的密钥管理页，省得自己翻菜单。粘上 Key 会自动测一次连接，通了立即启用。

密钥只存在浏览器 localStorage，请求由浏览器直连你填的地址，不经过任何中间服务器。想换回来随时点「回到本地」。

> 浏览器直连要求目标服务允许 CORS。国内几家里硅基流动最稳；如果提示跨域失败，换它或用自己的中转站。

## 语音输入说明

用的是浏览器自带的 SpeechRecognition，没有音频上传到本项目的任何地方（本项目没有服务端）。

| 浏览器 | 情况 |
|---|---|
| **Edge** | 走微软语音服务，国内可用，推荐 |
| Chrome | 走 Google 语音服务，国内网络下大概率报「连不上」，会提示换 Edge |
| Safari | 支持，iOS 需 14.5+ |
| Firefox | 不支持，麦克风按钮会变淡并提示用系统听写（Windows 按 `Win + H`） |

第一次点麦克风浏览器会要权限。没给权限、没设备、没听到声音都有对应提示，不会卡在「聆听中」。

## 数据与隐私

- 没有后端、没有账号、没有埋点、没有第三方脚本。
- 档案、路线进度、温度记录、今日一条全部存在你自己浏览器的 `localStorage` 里，清缓存就没了，换设备不同步。
- 恋爱求助是件羞耻感很重的事，「不用注册、没人知道我用过」是这个产品的底线，不是附加优点。

## 项目结构

```
heart-tactician/
├─ index.html           # 构建产物（GitHub Pages 入口）
├─ 心动参谋.html         # 同一份产物，本地双击用
├─ build.js             # 把 love-coach/ 内联成单文件
├─ love-coach/          # 源码
│  ├─ index.html        # 结构
│  ├─ styles.css        # 全部样式
│  ├─ data.js           # 所有内容库（男 / 女两套：场景、潜台词、检查规则、路线、日课）
│  └─ app.js            # 逻辑：解码引擎、对练、路线、温度计、语音
├─ tools/
│  └─ screenshots.js    # 生成 README 截图
├─ video-kit/           # 宣传视频流水线（可选，见其 README）
└─ assets/              # 截图
```

改完源码要重新构建：

```bash
node build.js     # → index.html + 心动参谋.html
```

源码目录里的 `index.html` 直接打开也能跑（用外链 css/js），方便调试。

## 怎么改内容

所有文案都在 `love-coach/data.js`，不在逻辑里：

- `SCENES_M / SCENES_F`：场景（局面、能说什么、别做什么、下一步）
- `PATTERNS_M / PATTERNS_F`：潜台词规则（正则 → 读到的意思 → 建议）
- `CHECK_RULES_M / CHECK_RULES_F`：发前检查的雷区
- `ROADMAP_*`、`TASKS_*`、`QUICK_CHIPS_*`、`PRACTICE_*`：路线、日课、快捷入口、对练人格

加一个场景照着现有结构写就行，不用碰 `app.js`。

## 已知限制

- 解码是**本地规则引擎**，覆盖 18 个常见局面和 21 条潜台词；没见过的说法会掉到兜底回答。接上大模型能补，但要自己填 Key。
- 输入还得手动粘贴，没做截图 OCR。
- 没有账号体系，数据不跨设备同步。
- 只做了 Web，没有原生 App。

## Roadmap

- [ ] 聊天截图直接识别，把输入成本降到零
- [ ] 复盘结果一键生成分享图（最适合传播的一块）
- [ ] 多对象档案
- [ ] PWA 离线安装
- [ ] 更多真实案例拆解

## 贡献

Issue 和 PR 都欢迎，尤其是**内容贡献**——真实翻车对话、地方化的表达、更准的潜台词规则。提 PR 时请说明这条规则针对什么局面，最好附一句真实语境。

## 许可与免责

[MIT](./LICENSE)。

这个项目不是心理咨询、不是法律建议。它不提供任何操控、跟踪、骚扰他人的方法；遇到家暴、威胁、跟踪等情况，请直接寻求专业帮助或报警。

---

### English

A love-and-dating advisor that refuses to sell pickup lines. Paste a whole chat log and it reconstructs, line by line, what the other person was actually thinking — and how your own message reads to them.

Single-file, zero-dependency, no backend, no account. Bilingual UI is Chinese-only for now; men's and women's modes ship separate content libraries rather than swapped pronouns.

MIT licensed. PRs welcome, especially content.

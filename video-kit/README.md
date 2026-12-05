# video-kit · 宣传视频流水线

生成「心动参谋」的宣传视频：4 个版本（男生 / 女生 × 横屏 / 竖屏），78 秒，30fps。

不是生成式动画，而是**真实界面截图 + 镜头缓动推近 + 字幕卡点**。软件演示片最重要的是让人看清每个功能长什么样。

## 依赖

- **Node.js**：只需内置模块，无需 npm install
- **ffmpeg**：需要 `libx264`、`drawtext`、`zoompan`（Windows 可用 winget / scoop 安装，或直接用 EVCapture 自带的）
- **Edge**（或 Chrome）：用于无头截图
- **中文字体**：默认找 `C:/Windows/Fonts/simhei.ttf`

可用环境变量覆盖：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `FFMPEG` | `ffmpeg` | ffmpeg 可执行文件路径 |
| `FONT_FILE` | `C\:/Windows/Fonts/simhei.ttf` | 中文字体，注意冒号要写成 `\:` |
| `EDGE` | Edge 默认安装路径 | 浏览器路径 |

## 三步

```bash
# 1. 截界面（2x 分辨率，横屏 2880×1620 / 竖屏 1008×1792）
node shots.js

# 2. 合成配乐（纯加法合成，72BPM 钢琴分解和弦，无版权风险）
node music.js

# 3. 渲染：node build_video.js <h|v> <m|f>
node build_video.js h m   # 男生横屏 → out_h_m.mp4
node build_video.js h f   # 女生横屏
node build_video.js v m   # 男生竖屏
node build_video.js v f   # 女生竖屏
```

`build_video.js` 开头的 `COPY` 对象就是全部字幕文案，改完重跑即可。

## 结构

- `shots.js` — 按幕截取界面状态（每个功能都是真实操作后的画面），产物在 `shots/`
- `music.js` — 合成 `piano.wav`
- `build_video.js` — 逐幕做 zoompan 运镜 + drawtext 字幕带，转场淡入淡出，最后 concat 合并、混音、压成 mp4
- `rethread.js` — 单独重截「对话复盘」一镜（调试用）

## 踩过的坑

- **concat 绝对路径**：ffmpeg 的 concat demuxer 会把 `C:/...` 当相对路径。列表里必须写纯文件名，并把 `cwd` 指到目录。
- **fontfile 转义**：路径要写成 `C\:/Windows/Fonts/simhei.ttf`（单反斜杠转义冒号）。写成 `C\\:` 会静默回退默认字体，中文全变豆腐块，而且只在 stderr 报 Fontconfig error。
- **无头截图空白**：`animation` / `transition` 会让内容停在 `opacity:0`。截图前必须注入 `*,*::before,*::after{animation:none!important;transition:none!important;}`。
- **字幕带必须不透明**：半透明会让下方界面内容透出来，读不清。
- 本机没有 TTS，所以这一版是「字幕 + 音乐卡点」，静音也能看懂。

竖屏是直接用移动布局截图生成的，不是把横屏画面塞进竖屏框。

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FF = process.env.FFMPEG || 'ffmpeg';
const DIR = __dirname;
const SHOTS = path.join(DIR, 'shots');
// 中文字体：默认用 Windows 黑体；其他平台用 FONT_FILE 指定（如 /System/Library/Fonts/PingFang.ttc）
const FONT = process.env.FONT_FILE || "C\\:/Windows/Fonts/simhei.ttf";
const FONTB = FONT;

const fmt = process.argv[2] || 'h';
const g = process.argv[3] || 'm';
const W = fmt === 'h' ? 1920 : 1080;
const H = fmt === 'h' ? 1080 : 1920;
const FPS = 30;

const COPY = {
  h: {
    m: {
      intro: ['心动参谋', '恋爱军师 · 逐句还原'],
      outro: ['真诚不是不会说话', '是你终于知道她在想什么', '心动参谋 · 双击即用，不用注册'],
      scenes: [
        ['home', 8, '别背话术，学会接住她', '深夜暖光 · 一个不教你套路的恋爱参谋'],
        ['chat', 9, '一：把处境说给我听', '18 个真实场景 → 局面 / 能说什么 / 别做什么 / 下一步'],
        ['thread', 10, '二：整段贴进来，逐句还原', '她读到这句时，脑子里到底在想什么'],
        ['check', 8, '三：发出去之前，先检查一遍', '踩雷句式当场拦下，命中就给改法'],
        ['prac', 9, '四：先在这里练，别在她身上试', '5 轮对练，每句打分；分低，她回得更短'],
        ['forge', 7, '五：场景 × 语气，直接抄', '真诚 / 温柔 / 幽默 / 成熟 / 俏皮'],
        ['road', 9, '六：别跳关，你在第几阶段', '四阶段检查项 + 关系温度走势'],
        ['profile', 8, '七：记住她说过的事', '名字、喜好、雷区、近况，聊天时自动带上']
      ]
    },
    f: {
      intro: ['心动参谋', '不猜心思 · 只看行动'],
      outro: ['不用猜，也不用演', '看清他怎么做，再决定你怎么走', '心动参谋 · 双击即用，不用注册'],
      scenes: [
        ['home', 8, '别猜心思，看他怎么做', '深夜暖光 · 一个不教你自我怀疑的参谋'],
        ['chat', 9, '一：把这段关系说给我听', '14 个女生视角场景 → 判断依据 / 能说什么 / 别做什么'],
        ['thread', 10, '二：整段贴进来，逐句还原', '他读到这句时，心里到底怎么想'],
        ['check', 8, '三：发出去之前，先检查一遍', '别把需要说成指控，别自己先把门关上'],
        ['prac', 9, '四：先在这里练，别在他身上试', '5 轮对练，每句打分；分低，他回得更慢'],
        ['forge', 7, '五：场景 × 语气，直接抄', '真诚 / 温柔 / 俏皮 / 清醒 / 有边界'],
        ['road', 9, '六：别再消耗，你在第几阶段', '四阶段判断项 + 关系温度走势'],
        ['profile', 8, '七：记住他做过的事', '名字、习惯、雷区、近况，聊天时自动带上']
      ]
    }
  },
  v: {
    m: {
      intro: ['心动参谋', '恋爱军师 · 逐句还原'],
      outro: ['真诚不是不会说话', '是你终于知道她在想什么', '心动参谋 · 双击即用'],
      scenes: [
        ['home', 8, '别背话术，学会接住她', '一个不教你套路的恋爱参谋'],
        ['chat', 9, '一 · 把处境说给我听', '局面 / 能说什么 / 别做 / 下一步'],
        ['thread', 10, '二 · 整段贴进来，逐句还原', '她读这句时在想什么'],
        ['check', 8, '三 · 发之前，先检查一遍', '踩雷句式当场拦下'],
        ['prac', 9, '四 · 先在这里练，别在她身上试', '5 轮对练，每句打分'],
        ['forge', 7, '五 · 场景 × 语气，直接抄', '真诚 / 温柔 / 幽默 / 成熟'],
        ['road', 9, '六 · 别跳关，你在第几阶段', '检查项 + 关系温度走势'],
        ['profile', 8, '七 · 记住她说过的事', '聊天时自动带上']
      ]
    },
    f: {
      intro: ['心动参谋', '不猜心思 · 只看行动'],
      outro: ['不用猜，也不用演', '看清他怎么做，再决定你怎么走', '心动参谋 · 双击即用'],
      scenes: [
        ['home', 8, '别猜心思，看他怎么做', '一个不教你自我怀疑的参谋'],
        ['chat', 9, '一 · 把这段关系说给我听', '判断依据 / 能说什么 / 别做'],
        ['thread', 10, '二 · 整段贴进来，逐句还原', '他读这句时在想什么'],
        ['check', 8, '三 · 发之前，先检查一遍', '别把需要说成指控'],
        ['prac', 9, '四 · 先在这里练，别在他身上试', '5 轮对练，每句打分'],
        ['forge', 7, '五 · 场景 × 语气，直接抄', '真诚 / 温柔 / 俏皮 / 清醒'],
        ['road', 9, '六 · 别再消耗，你在第几阶段', '判断项 + 关系温度走势'],
        ['profile', 8, '七 · 记住他做过的事', '聊天时自动带上']
      ]
    }
  }
};

const C = COPY[fmt][g];
const DARK = '0x0C0908';
const ROSE = '0xE9A0B5';
const WHITE = 'white';
const SUB = '0xD9C7BF';

function run(args) {
  execFileSync(FF, args, { stdio: 'inherit', maxBuffer: 1 << 26 });
}

function esc(t) {
  return t.replace(/\\/g, '\\\\').replace(/'/g, "\u2019").replace(/:/g, '：');
}

const introDur = 4;
const outroDur = 6;
const parts = [];
const subs = [];
let t = introDur;

for (const [name, dur, line1, line2] of C.scenes) {
  parts.push({ name, dur });
  subs.push({ t0: t + 0.5, t1: t + dur - 0.5, line1, line2 });
  t += dur;
}
const totalNoEdge = t + outroDur;

console.log('total', totalNoEdge.toFixed(1), 's  frames', Math.round(totalNoEdge * FPS));

function partFile(i) {
  return path.join(DIR, 'clip_' + fmt + '_' + g + '_' + i + '.mp4');
}

const ZOOM = fmt === 'h'
  ? "scale=2880:1620,zoompan=z='1+0.05*pow(on/240,0.85)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30"
  : "scale=1180:2098,zoompan=z='1+0.045*pow(on/240,0.85)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30";

C.scenes.forEach(([name, dur], i) => {
  const png = path.join(SHOTS, fmt + '_' + g + '_' + name + '.png').replace(/\\/g, '/');
  const out = partFile(i).replace(/\\/g, '/');
  const vf = ZOOM + ',fade=t=in:st=0:d=0.45,fade=t=out:st=' + (dur - 0.45).toFixed(2) + ':d=0.45,format=yuv420p';
  run(['-hide_banner', '-loglevel', 'error', '-y', '-loop', '1', '-i', png,
    '-t', String(dur), '-vf', vf, '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', out]);
  console.log('clip', name, dur + 's');
});

const introFile = partFile('intro').replace(/\\/g, '/');
const titleFs = fmt === 'h' ? 96 : 72;
const subFs = fmt === 'h' ? 30 : 26;
run(['-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'lavfi', '-i', 'color=c=' + DARK + ':s=' + W + 'x' + H + ':d=' + introDur + ':r=' + FPS,
  '-vf', "drawtext=fontfile='" + FONT + "':text='" + esc(C.intro[0]) + "':fontcolor=" + ROSE +
    ':fontsize=' + titleFs + ':x=(w-text_w)/2:y=(h-text_h)/2-40:' +
    "alpha='if(lt(t,0.8),t/0.8,if(lt(t,3.2),1,max(0,(4-t)/0.8)))'" + ',' +
    "drawtext=fontfile='" + FONT + "':text='" + esc(C.intro[1]) + "':fontcolor=" + SUB +
    ':fontsize=' + subFs + ':x=(w-text_w)/2:y=(h-text_h)/2+' + (titleFs * 0.75) + ':' +
    "alpha='if(lt(t,1.2),max(0,(t-0.6)/0.6),if(lt(t,3.2),1,max(0,(4-t)/0.8)))'" + ',' +
    'format=yuv420p',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', introFile]);
console.log('clip intro');

const outroFile = partFile('outro').replace(/\\/g, '/');
const oFs = fmt === 'h' ? 58 : 52;
const oFs2 = fmt === 'h' ? 40 : 34;
const oFs3 = fmt === 'h' ? 24 : 22;
const lineGap = Math.round(oFs * 1.5);
run(['-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'lavfi', '-i', 'color=c=' + DARK + ':s=' + W + 'x' + H + ':d=' + outroDur + ':r=' + FPS,
  '-vf', "drawtext=fontfile='" + FONT + "':text='" + esc(C.outro[0]) + "':fontcolor=" + WHITE +
    ':fontsize=' + oFs + ':x=(w-text_w)/2:y=(h-text_h)/2-' + lineGap * 1.2 + ':' +
    "alpha='if(lt(t,1.0),max(0,t/0.8),1)'" + ',' +
    "drawtext=fontfile='" + FONT + "':text='" + esc(C.outro[1]) + "':fontcolor=" + ROSE +
    ':fontsize=' + oFs2 + ':x=(w-text_w)/2:y=(h-text_h)/2+' + Math.round(lineGap * 0.4) + ':' +
    "alpha='if(lt(t,1.3),max(0,(t-0.7)/0.8),1)'" + ',' +
    "drawtext=fontfile='" + FONT + "':text='" + esc(C.outro[2]) + "':fontcolor=" + SUB +
    ':fontsize=' + oFs3 + ':x=(w-text_w)/2:y=(h-text_h)/2+' + Math.round(lineGap * 1.85) + ':' +
    "alpha='if(lt(t,1.8),max(0,(t-1.1)/0.8),1)'" + ',' +
    'format=yuv420p',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', outroFile]);
console.log('clip outro');

const listFile = path.join(DIR, 'list_' + fmt + '_' + g + '.txt');
const order = [introFile].concat(C.scenes.map((_, i) => partFile(i).replace(/\\/g, '/'))).concat([outroFile]);
fs.writeFileSync(listFile, order.map(f => "file '" + path.basename(f) + "'").join('\n'));

const silent = path.join(DIR, 'silent_' + fmt + '_' + g + '.mp4').replace(/\\/g, '/');
execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0',
  '-i', path.basename(listFile), '-c', 'copy', path.basename(silent)],
  { stdio: 'inherit', cwd: DIR });
console.log('concat ok');

const boxH = fmt === 'h' ? 214 : 344;
const t1Fs = fmt === 'h' ? 46 : 48;
const t2Fs = fmt === 'h' ? 25 : 26;
const t1X = fmt === 'h' ? 104 : 56;
const t2X = fmt === 'h' ? 106 : 58;
const barY = H - boxH;
const t1Y = barY + (fmt === 'h' ? 48 : 78);
const t2Y = t1Y + t1Fs + (fmt === 'h' ? 18 : 22);
const accentH = t1Fs + 6;
const accentY = t1Y + 2;

let filters = [
  'drawbox=x=0:y=' + barY + ':w=iw:h=' + boxH + ':color=' + DARK + ':t=fill'
];
subs.forEach(s => {
  const en = "enable='between(t," + s.t0.toFixed(2) + ',' + s.t1.toFixed(2) + ")'";
  filters.push('drawbox=x=' + (t1X - 34) + ':y=' + accentY + ':w=6:h=' + accentH +
    ':color=' + ROSE + '@0.9:t=fill:' + en);
  filters.push("drawtext=fontfile='" + FONT + "':text='" + esc(s.line1) + "':fontcolor=" + WHITE +
    ':fontsize=' + t1Fs + ':x=' + t1X + ':y=' + t1Y + ':' + en);
  filters.push("drawtext=fontfile='" + FONTB + "':text='" + esc(s.line2) + "':fontcolor=" + SUB +
    ':fontsize=' + t2Fs + ':x=' + t2X + ':y=' + t2Y + ':' + en);
});
filters.push('format=yuv420p');

const finalFile = path.join(DIR, 'out_' + fmt + '_' + g + '.mp4').replace(/\\/g, '/');
run(['-hide_banner', '-loglevel', 'error', '-y',
  '-i', silent,
  '-i', path.join(DIR, 'piano.wav').replace(/\\/g, '/'),
  '-filter_complex', '[' + '0:v]' + filters.join(',') + '[v]',
  '-map', '[v]', '-map', '1:a',
  '-af', 'volume=0.72,afade=t=in:st=0:d=2,afade=t=out:st=' + (totalNoEdge - 3).toFixed(1) + ':d=3',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', finalFile]);
console.log('OUT', finalFile);
const st = fs.statSync(finalFile);
console.log('size', (st.size / 1048576).toFixed(1) + 'MB');

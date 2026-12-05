/* 生成 README 用的界面截图
 * 用法：node tools/screenshots.js
 * 依赖：Edge（可用 EDGE 环境变量指定路径）
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const EDGE = process.env.EDGE || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
].find(p => fs.existsSync(p)) || 'msedge';

const FFMPEG = process.env.FFMPEG || 'C:/Program Files/EVCapture/ffmpeg.exe';

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const SIZE = '1440,900';

const base = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace('</head>',
    '<style>*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;}' +
    '.orb-ring{opacity:.5!important}</style></head>');

const seed = `
try {
  localStorage.clear();
  localStorage.setItem('xt_profile_v1', JSON.stringify({
    name: '小满', birth: '03-14',
    likes: '手冲咖啡、爬山、猫',
    dislikes: '迟到、烟味、被人指挥',
    recent: '下周三部门述职，想去看那个摄影展'
  }));
  localStorage.setItem('xt_temp_v1', JSON.stringify([
    { d: '2026-11-24', v: 52 }, { d: '2026-11-26', v: 58 }, { d: '2026-11-28', v: 55 },
    { d: '2026-11-30', v: 64 }, { d: '2026-12-01', v: 71 }, { d: '2026-12-03', v: 68 },
    { d: '2026-12-05', v: 80 }
  ]));
} catch (e) {}
`;

const goto = id => `document.querySelector('[data-view="${id}"]').click();`;

const THREAD = '我：周六下午那个摄影展，两点场，一起去？\\n她：好啊，我正好想去\\n我：我给你带杯手冲，你上次说喜欢\\n她：你怎么记得？\\n我：你是不是不想跟我待太久';

const shots = [
  ['cover', `window.scrollTo(0,0);`, 300],
  ['thread', `document.querySelector('[data-view="decode"]').click();
    document.querySelector('[data-mode="thread"]').click();
    var d=document.getElementById('decodeInput'); d.value="${THREAD}";
    document.getElementById('decodeBtn').click();
    setTimeout(function(){var s=document.querySelector('#view-decode .scroll-area'); if(s) s.scrollTop=300;},320);`, 700],
  ['practice', `${goto('practice')}document.getElementById('pracStartBtn').click();
    setTimeout(function(){
      var i=document.getElementById('pracInput'); i.value='周六那个展我看了，正好有两张票，一起去？';
      document.getElementById('pracSend').click();
    },420);`, 1100],
  ['road', `${goto('road')}`, 400],
  ['voice', `${goto('bot')}
    setTimeout(function(){
      var b=document.querySelector('#view-bot .mic-btn');
      b.classList.add('listening');
      document.querySelector('#view-bot .composer-inner').classList.add('mic-live');
      document.getElementById('botInput').value='她那句「随便你吧」，我其实没懂';
      var tip=document.querySelector('#view-bot .composer-tip');
      if(tip) tip.textContent='正在听你说…说完再点一下麦克风结束';
    },200);`, 600],
  ['call', `${goto('bot')}
    var c=document.getElementById('call');
    c.classList.add('on'); c.dataset.phase='speaking';
    document.body.classList.add('call-mode');
    document.getElementById('callTimer').textContent='02:47';
    document.getElementById('callState').textContent='正在说';
    document.getElementById('callMe').textContent='她说「随便你吧」，我到底该不该再约一次？';
    document.getElementById('callAI').innerHTML=
      '<div class="cc-s past">先别急着再约。</div>'+
      '<div class="cc-s past">这句「随便你吧」不是拒绝，是她在等你拿主意。</div>'+
      '<div class="cc-s">你就回：那我来定，周六两点，看完展去喝那家手冲。</div>';`, 500]
];

for (const [name, script, wait] of shots) {
  const html = base
    .replace('</head>', `<script>${seed}</script></head>`)
    .replace('</body>', `<script>setTimeout(function(){try{${script}}catch(e){console.error(e)}},${wait});</script></body>`);
  const tmp = path.join(OUT, '.' + name + '.html');
  fs.writeFileSync(tmp, html);
  const png = path.join(OUT, name + '.png');
  const url = 'file:///' + encodeURI(tmp.replace(/\\/g, '/')).replace(/#/g, '%23');
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--window-size=' + SIZE, '--screenshot=' + png.replace(/\\/g, '/'),
    '--virtual-time-budget=3000', url], { stdio: 'ignore' });
  fs.unlinkSync(tmp);
  if (fs.existsSync(FFMPEG)) {
    execFileSync(FFMPEG, ['-y', '-i', png, '-vf', 'scale=1280:-1', '-q:v', '2',
      path.join(OUT, name + '.jpg')], { stdio: 'ignore' });
  }
  console.log(name, (fs.statSync(png).size / 1024).toFixed(0) + 'KB');
}

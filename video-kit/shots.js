const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'shots');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const base = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace('</head>',
    '<style>*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;cursor:none!important;}</style></head>');

const seed = `
try {
  localStorage.setItem('xt_profile_v1', JSON.stringify({
    name: '小满', birth: '03-14',
    likes: '手冲咖啡、爬山、猫',
    dislikes: '迟到、烟味、被人指挥',
    recent: '下周三部门述职，想去看那个摄影展',
    stage: '2'
  }));
  localStorage.setItem('xt_road_v1', JSON.stringify({ 'm': [true,true,false,false], 'f': [true,true,false,false] }));
  var t = [], vals = [38,42,35,50,55,48,62,58,66,72,68,80];
  for (var i = 12; i >= 1; i--) {
    var d = new Date(Date.now() - i * 86400000);
    t.push({ d: d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'), v: vals[12-i] });
  }
  localStorage.setItem('xt_temp_v1', JSON.stringify(t));
} catch (e) {}
`;

const M_THREAD = '我：周末有空吗，想见一面\n她：最近有点忙\n我：那下周呢\n她：看情况吧\n我：你是不是不想见我';
const F_THREAD = '我：今天加班到九点，累死了\n他：辛苦了\n我：你都不问问我吃饭了没\n他：哦，那你吃了吗\n我：算了，你忙吧';

function scenes(g) {
  const F = g === 'f';
  const thread = F ? F_THREAD : M_THREAD;
  const ask = F
    ? '他回消息越来越慢，隔半天才回一个嗯，我该不该继续等'
    : '约了两次都被推了，她说最近有点忙，我该不该再问一次';
  const check = F ? '你都不问问我吃饭了没，你到底在不在乎我' : '多喝热水，早点睡，别想太多';
  const pracMsg = F ? '那你先忙，我不打扰了' : '在吗？今天怎么没回我';
  const goF = F ? `document.querySelector('.cv-ident [data-gender="f"]').click();` : '';

  const nav = v => `document.querySelector('[data-view="${v}"]').click();`;

  return [
    ['home', goF + `window.scrollTo(0,0);document.querySelector('#view-home .scroll-area, #view-home').scrollTop=0;`],

    ['chat', goF + `${nav('chat')}setTimeout(function(){document.getElementById('chatInput').value=${JSON.stringify(ask)};document.getElementById('sendBtn').click();},150);`],

    ['thread', goF + `${nav('decode')}setTimeout(function(){document.querySelector('#decodeTabs .seg-btn[data-mode="thread"]').click();document.getElementById('decodeInput').value=${JSON.stringify(thread)};document.getElementById('decodeBtn').click();setTimeout(function(){document.querySelector('#view-decode .scroll-area').scrollTop=330;},320);},150);`],

    ['check', goF + `${nav('decode')}setTimeout(function(){document.querySelector('#decodeTabs .seg-btn[data-mode="check"]').click();document.getElementById('decodeInput').value=${JSON.stringify(check)};document.getElementById('decodeBtn').click();setTimeout(function(){document.querySelector('#view-decode .scroll-area').scrollTop=300;},320);},150);`],

    ['prac', goF + `${nav('practice')}setTimeout(function(){document.getElementById('pracStartBtn').click();setTimeout(function(){document.getElementById('pracInput').value=${JSON.stringify(pracMsg)};document.getElementById('pracSend').click();},250);},150);`],

    ['forge', goF + `${nav('forge')}`],

    ['road', goF + `${nav('road')}`],

    ['profile', goF + `${nav('profile')}`]
  ];
}

const jobs = [];
for (const g of ['m', 'f']) {
  scenes(g).forEach(([name, script]) => jobs.push({ g, name, script, fmt: 'h' }));
  scenes(g).forEach(([name, script]) => jobs.push({ g, name, script, fmt: 'v' }));
}

const SIZE = { h: '1440,810', v: '504,896' };

for (const j of jobs) {
  const html = base
    .replace('</head>', '<script>' + seed + '</script></head>')
    .replace('</body>', '<script>setTimeout(function(){' + j.script + '},320);</script></body>');
  const tmp = path.join(OUT, '_' + j.fmt + j.g + '_' + j.name + '.html');
  fs.writeFileSync(tmp, html);
  const png = path.join(OUT, j.fmt + '_' + j.g + '_' + j.name + '.png');
  const pngU = png.replace(/\\/g, '/');
  const tmpU = tmp.replace(/\\/g, '/');
  execSync('"' + EDGE + '" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2' +
    ' --window-size=' + SIZE[j.fmt] +
    ' --screenshot=' + pngU + ' --virtual-time-budget=6000 "file:///' + encodeURI(tmpU) + '"',
    { stdio: 'ignore' });
  fs.unlinkSync(tmp);
  console.log(j.fmt + '_' + j.g + '_' + j.name);
}
console.log('done', jobs.length);

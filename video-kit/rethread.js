const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'shots');

const base = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace('</head>',
    '<style>*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;cursor:none!important;}</style></head>');

const seed = `
try {
  localStorage.setItem('xt_profile_v1', JSON.stringify({ name:'小满', birth:'03-14', likes:'手冲咖啡、爬山、猫', dislikes:'迟到、烟味、被人指挥', recent:'下周三部门述职，想去看那个摄影展', stage:'2' }));
  localStorage.setItem('xt_road_v1', JSON.stringify({ 'm': [true,true,false,false], 'f': [true,true,false,false] }));
  var t=[], v=[38,42,35,50,55,48,62,58,66,72,68,80];
  for (var i=12;i>=1;i--){ var d=new Date(Date.now()-i*86400000); t.push({d:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),v:v[12-i]}); }
  localStorage.setItem('xt_temp_v1', JSON.stringify(t));
} catch(e){}
`;

const THREAD = {
  m: '我：周六下午那个摄影展，两点场，一起去？\n她：好啊，我正好想去\n我：我给你带杯手冲，你上次说喜欢\n她：你怎么记得？\n我：你是不是不想跟我待太久',
  f: '我：今天加班到九点，累死了\n他：辛苦了\n我：你都不问问我吃饭了没\n他：哦，那你吃了吗\n我：算了，你忙吧'
};

const SIZE = { h: '1440,810', v: '504,896' };

for (const g of ['m', 'f']) {
  for (const fmt of ['h', 'v']) {
    const goF = g === 'f' ? `document.querySelector('.cv-ident [data-gender="f"]').click();` : '';
    const script = goF + `document.querySelector('[data-view="decode"]').click();setTimeout(function(){
      document.querySelector('#decodeTabs .seg-btn[data-mode="thread"]').click();
      document.getElementById('decodeInput').value=${JSON.stringify(THREAD[g])};
      document.getElementById('decodeBtn').click();
      setTimeout(function(){document.querySelector('#view-decode .scroll-area').scrollTop=330;},320);
    },150);`;
    const html = base.replace('</head>', '<script>' + seed + '</script></head>')
      .replace('</body>', '<script>setTimeout(function(){' + script + '},320);</script></body>');
    const tmp = path.join(OUT, '_t.html');
    fs.writeFileSync(tmp, html);
    const png = path.join(OUT, fmt + '_' + g + '_thread.png').replace(/\\/g, '/');
    execSync('"' + EDGE + '" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2' +
      ' --window-size=' + SIZE[fmt] + ' --screenshot=' + png +
      ' --virtual-time-budget=6000 "file:///' + encodeURI(tmp.replace(/\\/g, '/')) + '"', { stdio: 'ignore' });
    console.log(fmt + '_' + g + '_thread');
  }
}

/* ============================================================
   心动参谋 · 主逻辑
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 工具 ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const ICON = {
    bot: '<svg style="color:#fff"><use href="#i-heart"/></svg>',
    empty: '<svg width="34" height="34"><use href="#i-empty"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast('已复制，直接用'), () => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('已复制，直接用'); }
    catch (e) { toast('复制失败，手动选一下吧'); }
    document.body.removeChild(ta);
  }

  /* ---------- 本地存储 ---------- */
  const KEY_PROFILE = 'xt_profile_v1';
  const KEY_ROAD = 'xt_road_v1';
  const memStore = {};

  function readJSON(key, def) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : def;
    } catch (e) {
      return key in memStore ? memStore[key] : def;
    }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); }
    catch (e) { memStore[key] = val; }
  }

  let profile = Object.assign({
    name: '', birth: '', likes: '', dislikes: '', recent: '', stage: '0'
  }, readJSON(KEY_PROFILE, {}));

  /* ---------- 身份 ---------- */
  const KEY_GENDER = 'xt_gender_v1';
  let myGender = readJSON(KEY_GENDER, 'm') === 'f' ? 'f' : 'm';
  const isF = () => myGender === 'f';
  const peer = () => (isF() ? '他' : '她');
  const flip = s => (isF() ? String(s).split('她').join('他') : String(s));
  const roadKey = () => KEY_ROAD + (isF() ? '_f' : '_m');

  const GENDER_TEXT = {
    m: {
      navProfile: '她的档案',
      chatLead: '我不教你套路——套路能让她点头一次，接不住第二次。我只帮你看懂对方、说对话、别做错。',
      chatPh: '说说当时的情况，比如：约她看电影被拒绝了，她说最近有点忙…',
      pracNote: '每轮你说一句，她按真实节奏回你。说完给你打分、指出哪句会掉分、再给一条示范。',
      pracPh: '你真正会发出去的那句…',
      pracTitle: '她不是标准答案',
      pracDesc: '选一个人、一个处境，我扮演她，你练手。在这里说错不要钱——在她那儿说错才要钱。',
      pracPick: '① 选一个她',
      profileTitle: '她的档案',
      profileDesc: '记下来的细节，就是这个 App 最值钱的地方。聊天时我会自动带上她的名字和喜好。',
      lblName: '怎么称呼她',
      lblLikes: '她喜欢什么',
      lblDislikes: '她讨厌什么',
      lblRecent: '最近她提过的事',
      lblStage: '你们现在到哪一步了',
      favTitle: '她的小本本',
      phName: '她的名字或昵称',
      navRoad: '追爱路线',
      roadTitle: '追爱路线图',
      roadDesc: '四个阶段。别跳关——大多数失败不是不够努力，是阶段错了、动作太早。',
      rule1: '太短她没法接，太长她有压力',
      rule2: '时间、地点、细节，永远比形容词管用',
      rule3: '只讲自己是独白，只问她是面试'
    },
    f: {
      navProfile: '他的档案',
      chatLead: '我不教你套路——套路能让对方点头一次，接不住第二次。我只帮你看懂他、说对话、别耗自己。',
      chatPh: '说说当时的情况，比如：问他周末有没有空，他说看情况再说…',
      pracNote: '每轮你说一句，他按真实节奏回你。说完给你打分、指出哪句会掉分、再给一条示范。',
      pracPh: '你真正会发出去的那句…',
      pracTitle: '他不是标准答案',
      pracDesc: '选一个人、一个处境，我扮演他，你练手。在这里说错不要钱——在他那儿说错才要钱。',
      pracPick: '① 选一个他',
      profileTitle: '他的档案',
      profileDesc: '记下来的细节，就是这个 App 最值钱的地方。聊天时我会自动带上他的名字和习惯。',
      lblName: '怎么称呼他',
      lblLikes: '他喜欢什么',
      lblDislikes: '他讨厌什么',
      lblRecent: '最近他提过的事',
      lblStage: '你们现在到哪一步了',
      favTitle: '他的小本本',
      phName: '他的名字或昵称',
      navRoad: '关系路线',
      roadTitle: '关系路线图',
      roadDesc: '四个阶段。别跳关——大多数消耗不是不够爱，是阶段错了、让步太早。',
      rule1: '太短他没法接，太长他有压力',
      rule2: '时间、地点、细节，永远比形容词管用',
      rule3: '只讲自己是独白，只问他是面试'
    }
  };

  /* ---------- 视图切换 ---------- */
  let currentViewId = 'home';

  function viewMeta(id) {
    const P = peer();
    const map = {
      home: ['封面', ''],
      chat: ['军师对谈', '把当时的情况说清楚，我给你能直接发出去的话'],
      bot: ['AI 军师', '随便聊，我会追问、也会记住这次对话'],
      practice: ['对练室', '我扮演' + P + '，你练手。说错了不要紧'],
      forge: ['话术工坊', '选场景 + 选语气，直接拿去用'],
      decode: ['情绪解码', P + '说「没事」，到底是哪一种没事'],
      road: [isF() ? '关系路线图' : '追爱路线图', '先确认你在第几阶段，再决定做什么'],
      profile: [P + '的档案', '细节记得越多，建议越像人话']
    };
    return map[id] || map.chat;
  }

  function switchView(id) {
    currentViewId = id;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === id));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + id));
    document.body.classList.toggle('is-home', id === 'home');
    const meta = viewMeta(id);
    $('#viewTitle').textContent = meta[0];
    $('#viewHint').textContent = meta[1];
    if (id === 'decode') $('#viewHint').textContent = decodeHintText(decodeMode);
    if (id === 'road') { renderRoad(); renderTemp(); }
    if (id === 'profile') fillProfile();
    if (id === 'chat') scrollChat();
    if (id === 'practice') pracScroll();
    if (id === 'bot') {
      syncBotMode();
      scrollBot();
    }
  }

  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  $('#herPill').addEventListener('click', () => switchView('profile'));

  /* 封面 */
  $('.brand').addEventListener('click', () => switchView('home'));
  $('#heroEnter').addEventListener('click', () => switchView('chat'));
  $('#heroPractice').addEventListener('click', () => switchView('practice'));

  function syncHerPill() {
    const name = (profile.name || '').trim();
    $('#herName').textContent = name || (peer() + '的档案');
    $('#herAv').textContent = name ? name.slice(0, 1) : peer();
    const navLabel = $('.nav-item[data-view="profile"] .label');
    if (navLabel) navLabel.textContent = peer() + '的档案';
  }

  /* ---------- 聊天 ---------- */
  const chatInner = $('#chatInner');
  const chatScroll = $('#chatScroll');

  function scrollChat() {
    requestAnimationFrame(() => {
      chatScroll.scrollTop = chatScroll.scrollHeight;
    });
  }

  // 长卡片：滚到卡片顶部，而不是底部，保证先看到标题和诊断
  function focusEl(el) {
    requestAnimationFrame(() => {
      if (!el) return;
      const h = el.getBoundingClientRect().height;
      const viewH = chatScroll.clientHeight;
      if (h > viewH * 0.65) {
        const delta = el.getBoundingClientRect().top - chatScroll.getBoundingClientRect().top;
        chatScroll.scrollTop = chatScroll.scrollTop + delta - 12;
      } else {
        chatScroll.scrollTop = chatScroll.scrollHeight;
      }
    });
  }

  function pushUser(text) {
    const div = document.createElement('div');
    div.className = 'msg user';
    div.innerHTML =
      '<div class="avatar">我</div>' +
      '<div class="bubble-col"><div class="bubble">' + esc(text).replace(/\n/g, '<br>') + '</div></div>';
    chatInner.appendChild(div);
    scrollChat();
  }

  function pushBot(html, opt) {
    opt = opt || {};
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML =
      '<div class="avatar">' + ICON.bot + '</div>' +
      '<div class="bubble-col">' + html + '</div>';
    const col = div.querySelector('.bubble-col');
    const txt = readTextOf(col);
    const b = txt ? speakRow(col, txt, !!(txt.length > 110 && col.querySelector('.coach'))) : null;
    if (b) voxHintOnce();
    chatInner.appendChild(div);
    scrollChat();
    if (!opt.silent) Vox.auto(txt, b);
    return div;
  }

  function pushTyping() {
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML =
      '<div class="avatar">' + ICON.bot + '</div>' +
      '<div class="bubble-col"><div class="bubble" style="padding:12px 16px">' +
      '<div class="typing"><i></i><i></i><i></i></div></div></div>';
    chatInner.appendChild(div);
    scrollChat();
    return div;
  }

  function toneTagClass(tone) {
    return ['sincere', 'humor', 'gentle', 'calm', 'tease'].indexOf(tone) >= 0 ? 't-' + tone : '';
  }

  function toneName(tone) {
    return TONES[tone] ? TONES[tone].name : (tone || '参考');
  }

  function profileNote() {
    const bits = [];
    if (profile.recent && profile.recent.trim()) {
      bits.push('<b>' + peer() + '最近提过：</b>' + esc(profile.recent.trim()) + '。这是最好的切入点，比任何话术都管用。');
    }
    if (profile.dislikes && profile.dislikes.trim()) {
      bits.push('<b>' + peer() + '的雷区：</b>' + esc(profile.dislikes.trim()) + '。今天别踩。');
    }
    if (!bits.length) return '';
    return '<div class="next-step" style="background:#FFF8EE;color:#8A6135">' +
      bits.join('<br>') + '</div>';
  }

  function renderCoach(scene) {
    const name = (profile.name || '').trim();
    const headTag = name ? '给「' + esc(name) + '」' : '局面';

    let lines = '';
    scene.replies.forEach((r, i) => {
      lines +=
        '<div class="line-item">' +
          '<span class="tone-tag ' + toneTagClass(r.tone) + '">' + esc(toneName(r.tone)) + '</span>' +
          '<span class="line-text" data-copy="' + esc(r.text) + '">' + esc(r.text) + '</span>' +
          '<button class="copy-btn" data-copy="' + esc(r.text) + '">复制</button>' +
        '</div>';
    });

    let avoids = '';
    scene.avoid.forEach(a => {
      avoids += '<div class="avoid-item">' + esc(a) + '</div>';
    });

    const html =
      '<div class="coach">' +
        '<div class="coach-head">' +
          '<span class="tag">' + headTag + '</span>' +
          '<h3>' + esc(scene.name) + '</h3>' +
        '</div>' +
        '<div class="coach-body">' +
          '<div>' +
            '<div class="sec-label">先看懂局面</div>' +
            '<div class="diag">' + esc(scene.diag) + '</div>' +
          '</div>' +
          '<div>' +
            '<div class="sec-label">可以这么说 · 点一下复制</div>' +
            lines +
          '</div>' +
          '<div>' +
            '<div class="sec-label">这几件事别做</div>' +
            '<div class="avoid-list">' + avoids + '</div>' +
          '</div>' +
          '<div class="next-step"><b>下一步：</b>' + esc(scene.next) + '</div>' +
          profileNote() +
        '</div>' +
        '<div class="coach-foot">' +
          '<button data-act="copyall">复制全部话术</button>' +
          '<button data-act="forge" data-scene="' + scene.id + '">换个语气再看</button>' +
          '<button data-act="road">我在哪一阶段</button>' +
        '</div>' +
      '</div>';

    return html;
  }

  /* 关键词补充：让口语化的说法也能命中 */
  const EXTRA_KEYS = {
    cold: ['不回我', '没回我', '冷落', '敷衍', '半天不回', '突然不回', '越来越慢', '变慢', '消息变少', '回得晚'],
    comfort: ['哄', '哄她', '哄女孩', '安慰', '不高兴', '哭了', '难受'],
    quarrel: ['和好', '原谅我', '怪我', '怪我吗'],
    invite: ['拒绝我', '不出来', '约不出', '被拒'],
    confess: ['怎么追', '追女生', '追她', '追不到', '喜欢一个'],
    fade: ['不爱', '变冷', '没以前'],
    praise: ['夸', '嘴笨', '不会说话'],
    date: ['约会去哪', '带她去哪', '第一次见'],
    whatever: ['不知道吃', '吃什么'],
    stress: ['烦', '心情差']
  };

  function scoreScene(text, scene) {
    let s = 0;
    const keys = scene.keys.concat(EXTRA_KEYS[scene.id] || []);
    keys.forEach(k => {
      if (k && text.indexOf(k) >= 0) s += Math.min(k.length, 6) * 2;
    });
    if (text.indexOf(scene.name) >= 0) s += 8;
    return s;
  }

  function matchScenes(text) {
    const ranked = SCENES
      .map(s => ({ scene: s, score: scoreScene(text, s) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return ranked.slice(0, 3);
  }

  function isGreeting(text) {
    return /^(你好|您好|hi|hello|哈喽|在吗|嗨|嗨喽)[!！。.~]*$/i.test(text.trim());
  }

  function isMeta(text) {
    return /(你是谁|你叫什么|你能做什么|你会什么|怎么用|介绍一下自己|你是干什么)/.test(text);
  }

  const META_REPLY =
    '<div class="bubble">我是你的恋爱参谋，不教套路，只教三件事：<br><br>' +
    '① <b>看懂局面</b> —— ' + peer() + '那句话到底在说什么<br>' +
    '② <b>说对话</b> —— 给你能直接发出去的原话<br>' +
    '③ <b>别做错</b> —— 告诉你哪些动作会把关系推远<br><br>' +
    '我不会帮你「操控」谁。套路能让' + peer() + '点头一次，接不住第二次。</div>';

  const GREET_REPLY =
    '<div class="bubble">在。说说现在的情况吧——<br><br>' +
    '不用组织语言，就把事情原样丢给我：' + peer() + '说了什么、你们到哪一步了、你担心什么。<br><br>' +
    '比如：<b>「约她周末看展，她说最近有点忙，但也没说下周行不行。」</b></div>';

  function fallbackReply(text) {
    const recs = ['cold', 'invite', 'comfort'].map(id => SCENES.find(s => s.id === id));
    let btnHtml = '';
    recs.forEach(s => {
      btnHtml += '<button class="chip" data-jump="' + s.id + '">' + esc(s.name) + '</button>';
    });

    const html =
      '<div class="bubble">这句话我还没完全接住。要给你准的主意，我得先知道三件事：<br><br>' +
      '1. ' + peer() + '<b>原话</b>怎么说的？<br>' +
      '2. 你们现在<b>到哪一步</b>了——刚加微信、聊得来、还是已经见过面？<br>' +
      '3. 你<b>想要的结果</b>是什么——约出来、和好、还是就此打住？<br><br>' +
      '或者，直接选一个最接近的局面：</div>' +
      '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:9px">' + btnHtml + '</div>';

    return html;
  }

  function answer(text) {
    const t = text.trim();
    if (!t) return;

    if (isMeta(t)) { pushBot(META_REPLY); return; }
    if (isGreeting(t)) { pushBot(GREET_REPLY); return; }

    const matches = matchScenes(t);

    if (!matches.length) {
      pushBot(fallbackReply(t));
      return;
    }

    const top = matches[0];
    const card = pushBot(renderCoach(top.scene));
    focusEl(card);

    // 相关局面提示
    const others = matches.slice(1).filter(m => m.score >= top.score * 0.55);
    if (others.length) {
      let chips = '';
      others.forEach(m => {
        chips += '<button class="chip" data-jump="' + m.scene.id + '">' + esc(m.scene.name) + '</button>';
      });
      pushBot('<div style="font-size:12px;color:#A0918A;margin-bottom:7px">你可能也在问：</div>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap">' + chips + '</div>', { silent: true });
    }
  }

  function send(text) {
    const v = (text != null ? text : $('#chatInput').value).trim();
    if (!v) return;
    hideHero();
    pushUser(v);
    $('#chatInput').value = '';
    autoGrow($('#chatInput'));

    const typing = pushTyping();
    const delay = 420 + Math.min(v.length * 12, 700);
    setTimeout(() => {
      typing.remove();
      answer(v);
    }, delay);
  }

  function hideHero() {
    const hero = $('#chatHero');
    if (hero && !hero.classList.contains('hide')) hero.classList.add('hide');
  }

  function autoGrow(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 130) + 'px';
  }

  const input = $('#chatInput');
  let composing = false;

  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('input', () => autoGrow(input));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !composing) {
      e.preventDefault();
      send();
    }
  });

  $('#sendBtn').addEventListener('click', () => send());

  chatInner.addEventListener('click', e => {
    const copyEl = e.target.closest('[data-copy]');
    const actEl = e.target.closest('[data-act]');
    const jumpEl = e.target.closest('[data-jump]');

    if (copyEl) {
      copyText(copyEl.getAttribute('data-copy'));
      return;
    }
    if (jumpEl) {
      const scene = SCENES.find(s => s.id === jumpEl.dataset.jump);
      if (scene) {
        pushUser(scene.name);
        const typing = pushTyping();
        setTimeout(() => {
          typing.remove();
          const c = pushBot(renderCoach(scene));
          focusEl(c);
        }, 500);
      }
      return;
    }
    if (actEl) {
      const act = actEl.dataset.act;
      if (act === 'copyall') {
        const msg = actEl.closest('.coach');
        const texts = $$('.line-text', msg).map(n => '· ' + n.textContent);
        copyText(texts.join('\n'));
      } else if (act === 'forge') {
        const scene = SCENES.find(s => s.id === actEl.dataset.scene);
        switchView('forge');
        if (scene) selectForgeScene(scene.id);
      } else if (act === 'road') {
        switchView('road');
      }
    }
  });

  /* 快捷场景 */
  function renderQuickChips() {
    const wrap = $('#quickChips');
    wrap.innerHTML = '';
    QUICK_CHIPS.forEach(txt => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = txt;
      b.addEventListener('click', () => send(txt));
      wrap.appendChild(b);
    });
  }

  /* 开场：首屏引导由 hero 承担 */
  function bootChat() {
    const name = (profile.name || '').trim();
    if (!name) return;
    const hero = $('#chatHero');
    if (hero) {
      const p = hero.querySelector('p');
      if (p) p.innerHTML = '「' + esc(name) + '」的档案我记着。' + peer() + '的喜好和雷区，我都会带上。';
    }
  }

  document.addEventListener('click', e => {
    const card = e.target.closest('.hero-card');
    if (card && card.dataset.seed) send(card.dataset.seed);
  });

  /* ---------- 话术工坊 ---------- */
  let forgeSceneId = 'open';
  let forgeTone = 'all';

  function buildForge() {
    const grid = $('#forgeScenes');
    grid.innerHTML = '';
    SCENES.forEach(s => {
      const b = document.createElement('button');
      b.className = 'scene-btn' + (s.id === forgeSceneId ? ' active' : '');
      b.dataset.scene = s.id;
      b.textContent = s.name;
      b.addEventListener('click', () => selectForgeScene(s.id));
      grid.appendChild(b);
    });

    const row = $('#forgeTones');
    row.innerHTML = '';
    const tones = [{ key: 'all', name: '全部' }].concat(Object.keys(TONES).map(k => TONES[k]));
    tones.forEach(t => {
      const b = document.createElement('button');
      b.className = 'tone-btn' + (t.key === forgeTone ? ' active' : '');
      b.dataset.tone = t.key;
      b.textContent = t.name;
      b.addEventListener('click', () => {
        forgeTone = t.key;
        $$('.tone-btn').forEach(x => x.classList.toggle('active', x.dataset.tone === t.key));
        renderForgeResults();
      });
      row.appendChild(b);
    });
  }

  function selectForgeScene(id) {
    forgeSceneId = id;
    $$('.scene-btn').forEach(b => b.classList.toggle('active', b.dataset.scene === id));
    renderForgeResults();
  }

  function renderForgeResults() {
    const scene = SCENES.find(s => s.id === forgeSceneId) || SCENES[0];
    const stack = $('#forgeResults');
    let list = scene.replies.filter(r => forgeTone === 'all' || r.tone === forgeTone);

    if (!list.length) {
      stack.innerHTML = '<div class="empty-state">这个场景没有「' + esc(toneName(forgeTone)) +
        '」语气的现成话术。<br>换一个语气，或者去军师对谈里问我。</div>';
    } else {
      stack.innerHTML = list.map(r =>
        '<div class="result-card">' +
          '<div class="rc-meta">' + esc(toneName(r.tone)) + ' · ' + esc(TONES[r.tone] ? TONES[r.tone].hint : '') + '</div>' +
          '<div class="rc-text" data-copy="' + esc(r.text) + '" style="cursor:pointer">' + esc(r.text) + '</div>' +
        '</div>'
      ).join('');
    }

    $('#forgeAvoid').innerHTML =
      '<div class="sec-label">这个场景的雷区</div>' +
      '<div class="avoid-list">' + scene.avoid.map(a => '<div class="avoid-item">' + esc(a) + '</div>').join('') + '</div>' +
      '<div class="next-step" style="margin-top:14px"><b>下一步：</b>' + esc(scene.next) + '</div>';
  }

  $('#forgeAgain').addEventListener('click', () => {
    const scene = SCENES.find(s => s.id === forgeSceneId);
    const pick = scene.replies[Math.floor(Math.random() * scene.replies.length)];
    copyText(pick.text);
  });

  $('#forgeResults').addEventListener('click', e => {
    const el2 = e.target.closest('[data-copy]');
    if (el2) copyText(el2.getAttribute('data-copy'));
  });

  /* ---------- 情绪解码 / 发前检查 / 对话复盘 ---------- */
  let decodeMode = 'thread';

  const SAMPLES = {
    thread: THREAD_SAMPLES,
    read: ['随便你吧', '我没事，你忙吧', '呵呵', '你去吧', '我想想吧', '你人真好'],
    check: ['在吗', '多喝热水，早点睡', '你别想太多了', '你怎么又这样', '我早说了吧']
  };

  function placeholderOf(m) {
    const P = peer();
    if (m === 'thread') return '一行一句贴进来：\n我：周末有空吗，想见一面\n' + P + '：最近有点忙';
    if (m === 'read') return '粘贴' + P + '发来的消息，例如：' + (isF() ? '最近有点忙' : '随便你吧，我困了');
    return '粘贴你准备发出去的那句话，例如：你别想太多了，早点睡';
  }

  const RUN_TEXT = { thread: '复盘', read: '解码', check: '检查' };

  function buildSamples() {
    const wrap = $('#decodeSamples');
    wrap.innerHTML = '';
    const list = decodeMode === 'thread'
      ? (isF() ? THREAD_SAMPLES_F : THREAD_SAMPLES)
      : (SAMPLES[decodeMode] || []);
    list.forEach(s => {
      const label = typeof s === 'string' ? s : s.label;
      const value = typeof s === 'string' ? s : s.value;
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = label;
      b.addEventListener('click', () => {
        $('#decodeInput').value = value;
        decode();
      });
      wrap.appendChild(b);
    });
  }

  function levelText(l) {
    return l === 3 ? '危险' : (l === 2 ? '注意' : '正常');
  }

  function decodeRead(raw) {
    const hits = PATTERNS.filter(p => p.re.test(raw));

    if (!hits.length) {
      return '<div class="decode-card">' +
          '<div class="dc-head"><span class="quote">' + esc(raw) + '</span>' +
          '<span class="level level-1">信息不足</span></div>' +
          '<div class="dc-body">' +
            '<div class="dc-row"><div class="k">判读</div><div class="v strong">这句话没有明显的潜台词信号，大概率是字面意思。</div></div>' +
            '<div class="dc-row"><div class="k">但要注意</div><div class="v">单看一句话容易误判。真正的信号在三个地方：回复的<b>长度</b>变短了吗、<b>速度</b>变慢了吗、有没有<b>反问你</b>。三个同时变差，才是降温。</div></div>' +
            '<div class="dc-row"><div class="k">怎么接</div><div class="v">顺着字面接，但给一个具体的下一句。别用「嗯」「好」结束对话，那等于把球丢掉。</div></div>' +
          '</div>' +
        '</div>';
    }

    return hits.map(p =>
      '<div class="decode-card">' +
        '<div class="dc-head">' +
          '<span class="quote">' + esc(raw) + '</span>' +
          '<span class="level level-' + p.level + '">' + levelText(p.level) + '</span>' +
        '</div>' +
        '<div class="dc-body">' +
          '<div class="dc-row"><div class="k">' + peer() + '真正在说 · ' + esc(p.label) + '</div>' +
            '<div class="v strong">' + esc(p.meaning) + '</div></div>' +
          '<div class="dc-row"><div class="k">怎么接</div><div class="v">' + esc(p.advice) + '</div></div>' +
        '</div>' +
      '</div>'
    ).join('');
  }

  function decodeCheck(raw) {
    const hits = CHECK_RULES.filter(r => r.re.test(raw));
    const risk = hits.length >= 2 ? 3 : (hits.length === 1 ? 2 : 1);
    const riskLabel = risk === 3 ? '高风险' : (risk === 2 ? '有风险' : '基本安全');

    if (!hits.length) {
      return '<div class="decode-card">' +
          '<div class="dc-head"><span class="quote">' + esc(raw) + '</span>' +
          '<span class="level level-1">' + riskLabel + '</span></div>' +
          '<div class="dc-body">' +
            '<div class="dc-row"><div class="k">检查结果</div><div class="v strong">没有命中常见的雷区句式，这句可以发。</div></div>' +
            '<div class="dc-row"><div class="k">再确认三件事</div><div class="v">① 有没有在替' + peer() + '做决定？② 有没有在解释自己而不是回应' + peer() + '？③ 发出去之后，' + peer() + '好不好接下一句？</div></div>' +
            '<div class="dc-row"><div class="k">加分项</div><div class="v">结尾留一个轻的、可拒绝的钩子。比「你觉得呢」更好的是「我倾向 A，你要是不想出门就 B」。</div></div>' +
          '</div>' +
        '</div>';
    }

    const rows = hits.map(h =>
      '<div class="dc-row" style="padding-top:4px;border-top:1px dashed var(--line);margin-top:12px">' +
        '<div class="k" style="color:var(--danger);letter-spacing:.4px">命中 · ' + esc(h.label) + '</div>' +
        '<div class="v strong" style="margin-bottom:7px">' + esc(h.why) + '</div>' +
        '<div class="v" style="background:var(--mint-l);color:#33685A;border-radius:9px;padding:8px 11px;cursor:pointer" data-copy="' + esc(h.fix) + '">' +
          '改成这样说：' + esc(h.fix) +
        '</div>' +
      '</div>'
    ).join('');

    return '<div class="decode-card">' +
        '<div class="dc-head"><span class="quote">' + esc(raw) + '</span>' +
        '<span class="level level-' + risk + '">' + riskLabel + '</span></div>' +
        '<div class="dc-body">' +
          '<div class="dc-row"><div class="k">检查结果</div><div class="v strong">' +
            (hits.length === 1
              ? '这句话里有一处容易让' + peer() + '不舒服的表达。'
              : '这句话里有 ' + hits.length + ' 处容易让' + peer() + '不舒服的表达，建议整句重写。') +
          '</div></div>' +
          rows +
        '</div>' +
      '</div>';
  }

  /* 解码结果顶部的「听这一段」 */
  function attachResultSpeak(box) {
    const old = box.querySelector('.rd-bar');
    if (old) old.remove();
    const txt = readTextOf(box);
    if (!txt || txt.length < 6) return;
    const bar = document.createElement('div');
    bar.className = 'rd-bar';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'speak-btn';
    b.dataset.label = '听这一段';
    b.innerHTML = '<svg><use href="#i-voice"/></svg><span>听这一段</span>';
    b.addEventListener('click', () => {
      if (b.classList.contains('on')) { Vox.stop(); return; }
      Vox.speak(txt, { btn: b });
    });
    bar.appendChild(b);
    box.insertBefore(bar, box.firstChild);
  }

  function decode() {
    const raw = $('#decodeInput').value.trim();
    const box = $('#decodeResult');

    if (!raw) {
      const tip = decodeMode === 'thread'
        ? '把整段对话贴进来，一行一句。'
        : (decodeMode === 'read' ? '先把' + peer() + '那句话贴进来。' : '先把你准备发的那句话贴进来。');
      box.innerHTML = '<div class="empty-state">' + ICON.empty + '<br>' + tip + '</div>';
      return;
    }

    if (decodeMode === 'thread') {
      box.innerHTML = decodeThread(raw);
      attachResultSpeak(box);
      requestAnimationFrame(() => {
        const sc = box.closest('.scroll-area');
        if (!sc) return;
        const top = sc.scrollTop + box.getBoundingClientRect().top - sc.getBoundingClientRect().top - 72;
        sc.scrollTop = Math.max(0, top);
      });
      return;
    }
    box.innerHTML = decodeMode === 'read' ? decodeRead(raw) : decodeCheck(raw);
    attachResultSpeak(box);
  }

  function decodeHintText(m) {
    return m === 'thread'
      ? '把整段对话贴进来，逐句看' + peer() + '当时的想法'
      : (m === 'read' ? peer() + '说「没事」，到底是哪一种没事' : '发出去之前，先让我看一眼');
  }

  function applyDecodeMode(mode) {
    decodeMode = mode;
    $$('#decodeTabs .seg-btn').forEach(x => x.classList.toggle('active', x.dataset.mode === mode));
    $('#decodeInput').placeholder = placeholderOf(mode);
    $('#decodeBtn').textContent = RUN_TEXT[mode];
    $('#decodeInputRow').classList.toggle('tall', mode === 'thread');
    $('#threadHint').hidden = mode !== 'thread';
    $('#threadHint').textContent = '一行一句，用「我：」「' + peer() + '：」开头。直接复制聊天记录也行——认不出的句子会接在上一条后面。';
    $('#viewHint').textContent = decodeHintText(mode);
    $('#decodeResult').innerHTML = '';
    buildSamples();
  }

  $('#decodeTabs').addEventListener('click', e => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    applyDecodeMode(btn.dataset.mode);
  });

  $('#decodeResult').addEventListener('click', e => {
    const el2 = e.target.closest('[data-copy]');
    if (el2) copyText(el2.getAttribute('data-copy'));
  });

  $('#decodeBtn').addEventListener('click', decode);
  $('#decodeInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); decode(); }
  });

  /* ---------- 对话复盘：引擎 ---------- */
  const ME_PREFIX = /^(?:我|你|男|男方|B|b)[\s]*[:：]\s*/;
  const HER_PREFIX = /^(?:她|他|TA|Ta|ta|对方|女|女方|A|a)[\s]*[:：]\s*/;

  /* %M% = 我（在对方眼里）；%P% = 对方 */
  const meWord = () => (isF() ? '她' : '他');
  const prWord = () => peer();
  function say(s) {
    return esc(String(s == null ? '' : s))
      .split('%M%').join(meWord())
      .split('%P%').join(prWord());
  }

  const RE = {
    at: /^(在吗|在么|在不在|在\?)/,
    invite: /(一起|出来|有空|约你|约个|见面|吃个饭|看电影|看展|带你|要不要)/,
    specific: /(周[一二三四五六日]|明天|后天|今天|下午|晚上|\d+\s*点|\d+\s*号|那家|这个展|那次)/,
    care: /(早点睡|多喝|注意身体|别太累|记得吃|照顾好自己|多穿|别熬夜)/,
    concrete: /(我给你|我来接|我去接|我到了|我订|我买|我叫你|等你下班|我过去)/,
    invalidate: /(别想太多|别多想|没什么大不了|不至于|你想多了|别矫情|多大点事|这有什么)/,
    lecture: /(你应该|你得|其实你|我跟你说|说句实话|讲道理|你就不能)/,
    apology: /(对不起|抱歉|我错)/,
    excuse: /(但是|可是|我也是因为|我也是想|我本来|你也)/,
    quit: /(算了|那就算了|不打扰|当我没说|随你吧)/,
    ask: /[?？]/,
    weak: /(累死|好累|太累|撑不住|扛不住|压力好大|烦死|加班到|想哭|难受|emo|顶不住)/,
    blame: /(你都不|你也不|从来不|每次都|一点都不|你就不能|凭什么|你到底|你怎么不|说过几次|你是不是|是不是不想|是不是不喜欢)/,
    haha: /(哈哈|笑死|梗|逗你|嘻嘻)/,
    you: /你/
  };

  function parseThread(raw) {
    const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const out = [];
    lines.forEach(line => {
      const m = line.match(ME_PREFIX);
      if (m) { out.push({ who: 'me', text: line.slice(m[0].length).trim() }); return; }
      const h = line.match(HER_PREFIX);
      if (h) { out.push({ who: 'her', text: line.slice(h[0].length).trim() }); return; }
      if (out.length) {
        const last = out[out.length - 1];
        last.text = (last.text ? last.text + ' ' : '') + line;
      } else {
        out.push({ who: 'me', text: line });
      }
    });
    return out.filter(m => m.text);
  }

  function readMe(text) {
    const t = text.trim();
    const qs = (t.match(/[?？]/g) || []).length;
    const len = t.length;

    if (RE.at.test(t)) return {
      temp: 1, read: '又要先答应一声，%M%才说正事。',
      why: '「在吗」把开口的成本推给了%P%——%P%得先回一个「在」，你才说下一句。%P%要是不回，你连话都没说出口。',
      fix: '把事直接说完：「刚看到一个展，想到你。周六有空吗？」'
    };

    if (RE.quit.test(t)) return {
      temp: 0, read: '%M%放弃了。那我也不用再解释什么了。',
      why: '「算了」是你替%P%做的决定。%P%本来可能只是慢，现在连慢的机会都没有了。',
      fix: '别替%P%关门：「那等你有空，下周我再问一次。」然后真的去问。'
    };

    if (RE.invalidate.test(t)) return {
      temp: 0, read: '所以我的感受是错的。',
      why: '否定感受不会让%P%停止难过，只会让%P%停止跟你说。下一次%P%就不讲了。',
      fix: '先接住，再说事：「换我我也会烦。要不要说说？」'
    };

    if (RE.lecture.test(t)) return {
      temp: 0, read: '%M%在给我上课，不是在跟我说话。',
      why: '%P%要的是被理解，不是被指导。这些道理%P%可能比你还清楚。',
      fix: '把「你应该」换成「我有点担心你」——同一件事，位置完全不同。'
    };

    if (RE.apology.test(t) && RE.excuse.test(t)) return {
      temp: 1, read: '这个道歉听起来像在解释自己没错。',
      why: '「对不起，但是……」——「但是」之后才是你真正想说的，%P%听到的也是那句。',
      fix: '先只道歉，不加条件：「这件事是我的问题。我想了两天，是我没顾上你。」'
    };

    if (RE.blame.test(t)) return {
      temp: 0, read: '我在被算账。',
      why: '「你都不……」「你从来……」是审判句式。%P%听到的不是需求，是账。人一被算账就想防守，不想补偿。',
      fix: '把指控换成请求：「我今天有点想跟你说说话，你现在方便吗？」'
    };

    if (RE.weak.test(t) && !RE.ask.test(t) && !RE.invite.test(t)) return {
      temp: 2, read: '%M%在我面前说累。这是把我当自己人。',
      why: '人只对觉得安全的人示弱。这一句比十句「想你」更近——但它没有给%P%留接口，容易变成单向倒情绪。',
      fix: '示弱之后把话头递回去：「你那边呢，最近是不是也在赶那个项目？」'
    };

    if (RE.invite.test(t)) {
      if (RE.specific.test(t)) return {
        temp: 2, read: '%M%连时间地点都想好了，不用我操心。',
        why: '具体的时间地点，让%P%不用替你补细节，答应起来最省力。',
        fix: null
      };
      return {
        temp: 1, read: '有空吗……有空，但我不想马上说有空。',
        why: '「有空吗」把「去不去」和「什么时候」两个问题一起丢给%P%，%P%只能先拖。',
        fix: '给一个具体选项：「周日下午那个展，两点场，一起去？」'
      };
    }

    if (RE.care.test(t) && !RE.concrete.test(t)) return {
      temp: 1, read: '%M%关心我。但%M%关心的是「另一半」这个角色，不是我。',
      why: '这类话任何人都能说，复制粘贴就能发。关心一旦可以复制，就不算关心。',
      fix: '换成一件具体的事：「我给你点了杯热的，二十分钟到。」'
    };

    if (RE.concrete.test(t)) return {
      temp: 2, read: '%M%真的做了点什么。',
      why: '行动比形容词有力。%P%记不住你说过什么，但记得你做过什么。',
      fix: null
    };

    if (qs >= 2) return {
      temp: 1, read: '一个问题接一个问题，像在填表。',
      why: '连续提问会让%P%进入「作答」模式，而不是「聊天」模式。答完就想走。',
      fix: '一次只问一个，问完先说说你自己。'
    };

    if (qs === 0 && !RE.you.test(t) && len > 24) return {
      temp: 1, read: '%M%说了很多。但没有一句是给我的。',
      why: '整段都在讲自己，没有给%P%留一个可以接的口子。',
      fix: '结尾加一句指向%P%的话：「你那边呢，最近是不是也在赶那个项目？」'
    };

    if (len <= 4 && /^(嗯|哦|好|行|睡|知道|随便|无所谓)/.test(t)) return {
      temp: 0, read: '就这样结束了。',
      why: '这个长度的回复等于把对话关掉。%P%再热情也接不下去。',
      fix: '哪怕多一句：「好，那你先忙，晚上聊。」'
    };

    if (RE.haha.test(t)) return {
      temp: 2, read: '%M%有点意思。',
      why: '玩笑能降低压力。但它只是开场，接不住下一句就只是热闹。',
      fix: null
    };

    if (RE.you.test(t)) return {
      temp: 2, read: '%M%这句话里有我。',
      why: '把%P%放进句子里，比只讲自己要近一步。但要真有细节，才不算客套。',
      fix: null
    };

    return {
      temp: 1, read: '行，这句我还能接下去。',
      why: '这句话本身没问题，但它没有推进——%P%得自己找话题才能继续。',
      fix: '结尾留个钩子：一个具体的提议，或者一个关于%P%的问题。'
    };
  }

  function adjustMe(r, ctx, text) {
    const extra = [];
    if (ctx.meRun >= 3) {
      r.temp = Math.min(r.temp, 1);
      extra.push('这是你连发的第 ' + ctx.meRun + ' 条，%P%一条都没回。');
    }
    if (ctx.herShortStreak >= 2 && text.length > 30) {
      r.temp = Math.max(0, r.temp - 1);
      extra.push('%P%前面连续几条都很短，你这条还是很长——这个落差本身就是压力。');
    }
    if (ctx.prev && ctx.prev.who === 'her' && RE.ask.test(ctx.prev.text)) {
      r.temp = Math.max(0, r.temp - 1);
      extra.push('%P%上一条是在问你，你这条没接。');
    }
    if (extra.length) r.extra = extra.join(' ');
    return r;
  }

  function readHer(text) {
    const t = text.trim();
    const pat = PATTERNS.find(p => p.re.test(t));
    if (pat) return {
      temp: pat.level === 3 ? 0 : (pat.level === 2 ? 1 : 2),
      say: pat.meaning,
      advice: pat.advice
    };
    if (t.length <= 3) return {
      temp: 1, say: '只有' + t.length + '个字。%P%在收尾，但门还没关。',
      advice: '别在这句话上加码。抛一个具体的话题，或者先收住。'
    };
    if (RE.ask.test(t)) return {
      temp: 2, say: '%P%在反问你，说明%P%还愿意把这个球打回来。',
      advice: '认真回答，然后反问一件关于%P%的事——让%P%也有被问到的感觉。'
    };
    if (RE.haha.test(t)) return {
      temp: 2, say: '%P%笑了。这是当下最好的信号。',
      advice: '顺着这个玩笑再推一步，别急着转严肃话题。'
    };
    return {
      temp: 1, say: '中性回应。没拒绝，也没加码。',
      advice: '它的作用只是让对话不掉线。下一步得由你来。'
    };
  }

  function analyzeThread(msgs) {
    const out = [];
    let herShort = 0, meRun = 0;

    msgs.forEach((m, i) => {
      const prev = msgs[i - 1];
      if (m.who === 'her') {
        meRun = 0;
        out.push(Object.assign({}, m, readHer(m.text)));
        herShort = m.text.length <= 4 ? herShort + 1 : 0;
      } else {
        meRun += 1;
        const ctx = { prev, meRun, herShortStreak: herShort };
        out.push(Object.assign({}, m, adjustMe(readMe(m.text), ctx, m.text)));
      }
    });

    const me = out.filter(x => x.who === 'me');
    const her = out.filter(x => x.who === 'her');
    const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x.text.length, 0) / a.length) : 0;
    const avgMe = avg(me);
    const avgHer = avg(her);
    const herQ = her.filter(x => RE.ask.test(x.text)).length;
    const engage = her.reduce((s2, x) =>
      s2 + (x.text.length > 8 ? 2 : (x.text.length > 4 ? 1 : 0)) + (RE.ask.test(x.text) ? 2 : 0), 0);

    let maxRun = 0, run = 0;
    out.forEach(x => {
      if (x.who === 'me') { run += 1; maxRun = Math.max(maxRun, run); }
      else run = 0;
    });

    const invited = me.some(x => RE.invite.test(x.text) && RE.specific.test(x.text));
    return { out, me, her, avgMe, avgHer, herQ, engage, maxRun, invited };
  }

  function decodeThread(raw) {
    const msgs = parseThread(raw);

    if (msgs.length < 2) {
      return '<div class="decode-card">' +
          '<div class="dc-head"><span class="quote">只认出 1 句</span><span class="level level-1">太短</span></div>' +
          '<div class="dc-body">' +
            '<div class="dc-row"><div class="k">怎么贴</div><div class="v strong">一行一句，前面加「我：」或「' + prWord() + '：」。</div></div>' +
            '<div class="dc-row"><div class="k">例如</div><div class="v">我：周末有空吗<br>' + prWord() + '：最近有点忙</div></div>' +
            '<div class="dc-row"><div class="k">为什么</div><div class="v">至少要一个来回，我才看得出谁在推进、谁在收。</div></div>' +
          '</div>' +
        '</div>';
    }

    const a = analyzeThread(msgs);
    const P = prWord();
    const cls = t => t === 2 ? 'w' : (t === 1 ? 'f' : 'c');
    const word = t => t === 2 ? '暖' : (t === 1 ? '平' : '凉');

    const strip = a.out.map(x =>
      '<i class="' + cls(x.temp) + '" style="flex:' + Math.max(1, x.text.length) + ' 1 0;' +
      'height:' + (x.temp === 2 ? 26 : (x.temp === 1 ? 16 : 8)) + 'px" title="' +
      (x.who === 'me' ? '你' : P) + '：' + esc(x.text.slice(0, 18)) + '"></i>'
    ).join('');

    const flow = a.out.map(x => {
      const isMe = x.who === 'me';
      let note;
      if (isMe) {
        note =
          '<div class="tn-line lead"><b>' + P + '读到</b>「' + say(x.read) + '」</div>' +
          '<div class="tn-line"><b>为什么</b>' + say(x.why) + '</div>' +
          (x.extra ? '<div class="tn-line warn"><b>还有</b>' + say(x.extra) + '</div>' : '') +
          (x.fix ? '<div class="tn-fix" data-copy="' + esc(x.fix) + '"><b>改成</b>' + say(x.fix) + '</div>' : '');
      } else {
        note =
          '<div class="tn-line"><b>' + P + '在说</b>' + say(x.say) + '</div>' +
          '<div class="tn-line"><b>你可以</b>' + say(x.advice) + '</div>';
      }
      return '<div class="th-item ' + x.who + ' ' + cls(x.temp) + '">' +
          '<div class="ti-top"><span class="ti-who">' + (isMe ? '你' : P) + '</span>' +
          '<span class="ti-temp">' + word(x.temp) + '</span></div>' +
          '<p class="ti-text">' + esc(x.text) + '</p>' +
          '<div class="ti-note">' + note + '</div>' +
        '</div>';
    }).join('');

    const facts = [];
    if (a.her.length === 0) {
      facts.push(['bad', P + '一句都没回。']);
    } else if (a.me.length / a.her.length >= 2.2) {
      facts.push(['bad', '你 ' + a.me.length + ' 条，' + P + ' ' + a.her.length + ' 条。比例 ' +
        (a.me.length / a.her.length).toFixed(1) + ' : 1。']);
    } else {
      facts.push(['good', '消息量 ' + a.me.length + ' : ' + a.her.length + '，是一来一回。']);
    }

    if (a.her.length && a.avgHer > 0) {
      const r = a.avgMe / a.avgHer;
      if (r >= 2.5) {
        facts.push(['bad', '你平均 ' + a.avgMe + ' 字，' + P + '平均 ' + a.avgHer + ' 字，差 ' + r.toFixed(1) + ' 倍。']);
      } else if (r >= 1.5) {
        facts.push(['flat', '你平均 ' + a.avgMe + ' 字，' + P + ' ' + a.avgHer + ' 字，你的话明显更多。']);
      } else {
        facts.push(['good', '你平均 ' + a.avgMe + ' 字，' + P + ' ' + a.avgHer + ' 字，长度接近。']);
      }
    }

    if (a.herQ === 0) {
      facts.push(a.engage >= 4
        ? ['flat', '没有反问，但每条都带了自己的信息。']
        : ['bad', P + '全程没问过你一个问题，也没多说一个字。']);
    } else {
      facts.push(['good', P + '反问了 ' + a.herQ + ' 次。']);
    }

    if (a.maxRun >= 2) {
      facts.push(a.maxRun >= 3
        ? ['bad', '最长一次你连发 ' + a.maxRun + ' 条，中间没有回应。']
        : ['flat', '有过一次连发 ' + a.maxRun + ' 条。']);
    }

    facts.push(a.invited
      ? ['good', '有一次落到具体时间的邀约。']
      : ['bad', '全程没有一次落到具体时间的邀约。']);

    const factHtml = facts.map(f =>
      '<li class="f-' + f[0] + '"><i>' + (f[0] === 'good' ? '✓' : (f[0] === 'bad' ? '×' : '·')) + '</i>' + f[1] + '</li>'
    ).join('');

    let verdict;
    if (a.her.length === 0) {
      verdict = '这条线上只有你一个人在说话。别再补第 ' + (a.me.length + 1) + ' 条了——' + P + '不是没看到，是不在。';
    } else if (a.maxRun >= 3) {
      verdict = '你连发了 ' + a.maxRun + ' 条，中间' + P + '一条没回。这不是热情，是压力。停一下，把主动权还回去。';
    } else if (a.avgHer > 0 && a.avgMe / a.avgHer >= 2.6) {
      verdict = '问题不在某一句，在结构：你在输出，' + P + '在收。你把话都说完了，' + P + '没有位置可待。';
    } else if (a.herQ === 0 && a.engage < 3) {
      verdict = P + '全程没有问过你一个问题，也没多说一个字。这段里' + P + '一直在回答，没有一次好奇——这是最容易被忽略的降温信号。';
    } else if (!a.invited) {
      verdict = '这段没有明显问题，只是缺一个动作：把它变成一个有时间、有地点的见面。聊得再好，不见面也只是手机里的关系。';
    } else {
      verdict = '这段是健康的：有来回、有具体、有邀约。接下来的问题不在聊天里了。';
    }

    const worst = a.me.filter(x => x.fix).sort((x, y) => x.temp - y.temp)[0];

    return '<div class="th-report">' +
        '<div class="th-card">' +
          '<div class="th-head"><span class="th-title">这段对话的温度</span>' +
          '<span class="th-meta">共 ' + a.out.length + ' 句</span></div>' +
          '<div class="th-strip">' + strip + '</div>' +
          '<div class="th-legend">' +
            '<span><i class="w"></i>接住了</span>' +
            '<span><i class="f"></i>没推进</span>' +
            '<span><i class="c"></i>掉分了</span>' +
          '</div>' +
        '</div>' +

        '<div class="th-card">' +
          '<div class="th-head"><span class="th-title">逐句还原</span>' +
          '<span class="th-meta">一句一句往下看</span></div>' +
          '<div class="th-flow">' + flow + '</div>' +
        '</div>' +

        '<div class="th-card">' +
          '<div class="th-head"><span class="th-title">这段对话的事实</span>' +
          '<span class="th-meta">不带评价</span></div>' +
          '<ul class="th-facts">' + factHtml + '</ul>' +
        '</div>' +

        '<div class="th-verdict">' +
          '<div class="tv-label">一句话</div>' +
          '<p class="tv-text">' + esc(verdict) + '</p>' +
          (worst ? '<div class="tv-fix" data-copy="' + esc(worst.fix) + '">' +
            '<b>最该改的一句</b>' +
            '<span class="tv-old">' + esc(worst.text) + '</span>' +
            '<span class="tv-new">' + say(worst.fix) + '</span>' +
          '</div>' : '') +
        '</div>' +
      '</div>';
  }

  /* ---------- 路线图 ---------- */
  function renderRoad() {
    const state = readJSON(roadKey(), {});
    const wrap = $('#roadList');
    wrap.innerHTML = '';

    ROADMAP.forEach((st, idx) => {
      const active = String(profile.stage) === String(idx);
      const div = document.createElement('div');
      div.className = 'stage' + (active ? ' active' : '');

      let checks = '';
      st.checks.forEach((c, i) => {
        const key = 's' + idx + '_' + i;
        const on = !!state[key];
        checks +=
          '<label class="check">' +
            '<input type="checkbox" data-key="' + key + '"' + (on ? ' checked' : '') + '>' +
            '<span class="box"><svg style="color:#fff"><use href="#i-check"/></svg></span>' +
            '<span>' + esc(c) + '</span>' +
          '</label>';
      });

      div.innerHTML =
        '<div class="stage-no">' + st.no + '</div>' +
        '<div class="stage-card">' +
          '<h3>' + esc(st.title) + '</h3>' +
          '<div class="sub">' + esc(st.sub) + '</div>' +
          '<div class="check-list">' + checks + '</div>' +
          '<div class="stage-warn">' + esc(st.warn) + '</div>' +
        '</div>';

      wrap.appendChild(div);
    });

    $$('#roadList input[type=checkbox]').forEach(cb => {
      cb.addEventListener('change', () => {
        const s = readJSON(roadKey(), {});
        s[cb.dataset.key] = cb.checked;
        writeJSON(roadKey(), s);
      });
    });
  }

  /* ---------- 档案 ---------- */
  const P_FIELDS = {
    name: '#pName', birth: '#pBirth', likes: '#pLikes',
    dislikes: '#pDislikes', recent: '#pRecent', stage: '#pStage'
  };

  function fillProfile() {
    Object.keys(P_FIELDS).forEach(k => {
      const node = $(P_FIELDS[k]);
      if (node) node.value = profile[k] || (k === 'stage' ? '0' : '');
    });
    renderFavs();
  }

  function saveProfile() {
    Object.keys(P_FIELDS).forEach(k => {
      const node = $(P_FIELDS[k]);
      if (node) profile[k] = node.value;
    });
    writeJSON(KEY_PROFILE, profile);
    syncHerPill();
    const hint = $('#pSaved');
    hint.classList.add('show');
    setTimeout(() => hint.classList.remove('show'), 1600);
    toast('档案已保存');
    renderFavs();
  }

  $('#pSave').addEventListener('click', saveProfile);

  Object.keys(P_FIELDS).forEach(k => {
    const node = $(P_FIELDS[k]);
    if (node) {
      node.addEventListener('change', () => {
        profile[k] = node.value;
        writeJSON(KEY_PROFILE, profile);
        syncHerPill();
      });
    }
  });

  function renderFavs() {
    const wrap = $('#favList');
    const rows = [];

    const split = v => String(v || '').split(/[,，、;；\s]+/).filter(Boolean);

    if (profile.birth && profile.birth.trim()) {
      rows.push({ ico: '日', k: '生日', v: profile.birth.trim() });
    }
    split(profile.likes).forEach(x => rows.push({ ico: '喜', k: '喜欢', v: x }));
    split(profile.dislikes).forEach(x => rows.push({ ico: '雷', k: '避开', v: x }));
    if (profile.recent && profile.recent.trim()) {
      rows.push({ ico: '近', k: '最近', v: profile.recent.trim() });
    }

    if (!rows.length) {
      wrap.innerHTML = '<div class="empty-state" style="padding:26px 10px">' + ICON.empty +
        '<br>还没有记录。' + peer() + '随口说过的一句话，都值得记在这里。</div>';
      return;
    }

    wrap.innerHTML = rows.map(r =>
      '<div class="fav-item">' +
        '<span class="ico">' + r.ico + '</span>' +
        '<span class="txt"><strong>' + esc(r.k) + '</strong> · ' + esc(r.v) + '</span>' +
      '</div>'
    ).join('');
  }

  /* ---------- 今日功课 ---------- */
  function todayIndex() {
    const d = new Date();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return seed % TASKS.length;
  }

  /* ---------- 今日一条 ---------- */
  const KEY_DAILY = 'xt_daily_v1';

  function todayStr(d) {
    const t = d || new Date();
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' +
      String(t.getDate()).padStart(2, '0');
  }

  let daily = readJSON(KEY_DAILY, null);

  function syncDaily() {
    const today = todayStr();
    if (!daily || daily.day !== today) {
      const n = Math.floor(Date.now() / 86400000);
      daily = {
        day: today,
        idx: (n + (isF() ? 5 : 0)) % TASKS.length,
        done: false,
        streak: daily ? (daily.streak || 0) : 0,
        last: daily ? (daily.last || '') : ''
      };
      writeJSON(KEY_DAILY, daily);
    }
  }

  function renderTask() {
    syncDaily();
    const i = ((daily.idx % TASKS.length) + TASKS.length) % TASKS.length;
    $('#todayTask').textContent = TASKS[i];
    const d = new Date();
    $('#tcDate').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日';
    $('.today-card').classList.toggle('done', !!daily.done);
    $('#taskDone').textContent = daily.done ? '今天已完成' : '做完了';
    $('#tcStreak').textContent = daily.streak > 0 ? '连续 ' + daily.streak + ' 天' : '';
  }

  $('#taskDone').addEventListener('click', () => {
    syncDaily();
    if (daily.done) { toast('今天已经记过了'); return; }
    const y = new Date(Date.now() - 86400000);
    daily.streak = daily.last === todayStr(y) ? (daily.streak || 0) + 1 : 1;
    daily.last = todayStr();
    daily.done = true;
    writeJSON(KEY_DAILY, daily);
    renderTask();
    toast(daily.streak > 1 ? '连续 ' + daily.streak + ' 天，厉害' : '记下了');
  });

  $('#taskRefresh').addEventListener('click', () => {
    syncDaily();
    daily.idx = (daily.idx + 1) % TASKS.length;
    writeJSON(KEY_DAILY, daily);
    renderTask();
  });

  /* ---------- 关系温度计 ---------- */
  const KEY_TEMP = 'xt_temp_v1';

  function readTemp() {
    const a = readJSON(KEY_TEMP, []);
    return Array.isArray(a) ? a : [];
  }

  function renderTemp() {
    const arr = readTemp();
    const box = $('#tempChart');
    const now = arr.length ? arr[arr.length - 1].v : null;
    const prev = arr.length > 1 ? arr[arr.length - 2].v : null;

    $('#tempNow').textContent = now == null ? '—' : now;
    const dEl = $('#tempDelta');
    if (now != null && prev != null) {
      const d = now - prev;
      dEl.textContent = (d > 0 ? '+' : '') + d;
      dEl.className = d > 0 ? 'up' : (d < 0 ? 'down' : 'flat');
    } else {
      dEl.textContent = '';
    }

    if (arr.length < 2) {
      box.innerHTML = '<div class="temp-empty">记下两次，就能看到走势。<br>这不是考核，是让你自己看见变化。</div>';
      return;
    }

    const W = 720, H = 168, L = 14, R = 706, T = 26, B = 132;
    const n = arr.length;
    const x = i => L + (R - L) * (i / (n - 1));
    const y = v => B - (B - T) * (Math.max(0, Math.min(100, v)) / 100);

    const line = arr.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    const area = line + ' L' + x(n - 1).toFixed(1) + ' ' + B + ' L' + x(0).toFixed(1) + ' ' + B + ' Z';

    const grid = [25, 50, 75].map(v =>
      '<line x1="' + L + '" y1="' + y(v).toFixed(1) + '" x2="' + R + '" y2="' + y(v).toFixed(1) +
      '" stroke="#F1E6E0" stroke-width="1" stroke-dasharray="3 4"/>').join('');

    const dots = arr.map((p, i) =>
      '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="' + (i === n - 1 ? 4.5 : 2.6) +
      '" fill="' + (i === n - 1 ? '#E0566F' : '#fff') + '" stroke="#E0566F" stroke-width="1.6"/>').join('');

    const lastY = y(now);
    const label = '<text x="' + x(n - 1).toFixed(1) + '" y="' + (lastY - 12).toFixed(1) +
      '" text-anchor="middle" font-size="13" font-weight="700" fill="#BE3E57">' + now + '</text>';

    box.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="auto" role="img" aria-label="关系温度走势">' +
        '<defs><linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#E0566F" stop-opacity="0.20"/>' +
          '<stop offset="100%" stop-color="#E0566F" stop-opacity="0"/>' +
        '</linearGradient></defs>' +
        grid +
        '<path d="' + area + '" fill="url(#tempGrad)"/>' +
        '<path d="' + line + '" fill="none" stroke="#E0566F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        dots + label +
      '</svg>' +
      '<div class="temp-axis"><span>' + esc(arr[0].d.slice(5)) + '</span>' +
      '<span>' + esc(arr[n - 1].d.slice(5)) + '</span></div>';
  }

  $('#tempBtns').addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    const v = Number(b.dataset.v);
    const arr = readTemp();
    const today = todayStr();
    const last = arr[arr.length - 1];
    if (last && last.d === today) last.v = v;
    else arr.push({ d: today, v });
    if (arr.length > 60) arr.shift();
    writeJSON(KEY_TEMP, arr);
    $$('#tempBtns button').forEach(x => x.classList.toggle('on', Number(x.dataset.v) === v));
    renderTemp();
    toast('记下了');
  });


  /* ============================================================
     AI 军师
     ============================================================ */
  const KEY_LLM = 'xt_llm_v1';
  const botInner = $('#botInner');
  const botScroll = $('#botScroll');
  const botInput = $('#botInput');

  const DEFAULTS = { base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', key: '' };
  let llmCfg = Object.assign({}, DEFAULTS, readJSON(KEY_LLM, {}));

  /* 常见模型预设：地址和型号都替用户填好，用户只需要拿 Key。
     site 是给用户看的域名，get 是真正跳转的拿 Key 页面。 */
  const LLM_PROVIDERS = [
    {
      id: 'deepseek', name: 'DeepSeek', letter: 'DS', c1: '#4D6BFE', c2: '#93A6FF',
      tag: '便宜 · 最多人选',
      base: 'https://api.deepseek.com/v1', model: 'deepseek-chat',
      site: 'platform.deepseek.com', get: 'https://platform.deepseek.com/api_keys',
      hint: '登录后点左边「API keys」→ 创建 → 复制那串 sk- 开头的。账户要先充 10 元才能调用。'
    },
    {
      id: 'moonshot', name: 'Kimi', letter: 'KM', c1: '#1F2329', c2: '#5A616B',
      tag: '中文长文强',
      base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k',
      site: 'platform.moonshot.cn', get: 'https://platform.moonshot.cn/console/api-keys',
      hint: '注册会送一点体验额度 → 打开「API Key 管理」→ 新建 → 复制。'
    },
    {
      id: 'qwen', name: '通义千问', letter: 'QW', c1: '#615CED', c2: '#A08CFF',
      tag: '阿里 · 有免费额度',
      base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus',
      site: 'bailian.console.aliyun.com', get: 'https://bailian.console.aliyun.com/',
      hint: '用阿里云账号登录 → 右上角「API-KEY」→ 创建 → 复制。新用户每个模型有免费额度。'
    },
    {
      id: 'zhipu', name: '智谱 GLM', letter: 'GLM', c1: '#2F6BFF', c2: '#7FA6FF',
      tag: 'flash 型号免费',
      base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash',
      site: 'open.bigmodel.cn', get: 'https://open.bigmodel.cn/usercenter/apikeys',
      hint: '注册 → 右上角头像 →「API Keys」→ 复制。glm-4-flash 这个型号目前免费，拿它试最省。'
    },
    {
      id: 'silicon', name: '硅基流动', letter: 'SF', c1: '#12A594', c2: '#63D6C1',
      tag: '一个 Key 通多家',
      base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct',
      site: 'cloud.siliconflow.cn', get: 'https://cloud.siliconflow.cn/account/ak',
      hint: '注册送额度 →「API 密钥」→ 新建 → 复制。它有免费型号，浏览器直连也最稳。'
    },
    {
      id: 'custom', name: '其它 / 中转站', letter: '＋', c1: '#A0918A', c2: '#D3C4BD',
      tag: '自己有地址就选这个',
      base: '', model: '',
      site: '', get: '',
      hint: '把中转站或自建服务给的「接口地址」「模型名」填到下面「高级」里。地址通常要以 /v1 结尾。'
    }
  ];

  const providerOf = id => LLM_PROVIDERS.find(p => p.id === id) || null;

  /* 先把当前配置映射到某一张卡片上：认 provider，认地址，都不认就是老配置的自建地址 */
  let llmPick = (() => {
    if (llmCfg.provider && providerOf(llmCfg.provider)) return llmCfg.provider;
    const hit = LLM_PROVIDERS.find(p => p.base && p.base === llmCfg.base);
    if (hit) return hit.id;
    return llmCfg.key ? 'custom' : 'deepseek';
  })();

  let llmCustom = {
    base: llmPick === 'custom' ? (llmCfg.base || '') : '',
    model: llmPick === 'custom' ? (llmCfg.model || '') : ''
  };

  function llmLabel() {
    const p = providerOf(llmCfg.provider);
    if (p && p.id !== 'custom') return p.name;
    if (p) return '自定义';
    const hit = LLM_PROVIDERS.find(x => x.base && x.base === llmCfg.base);
    return hit ? hit.name : (llmCfg.key ? '自定义' : llmCfg.model);
  }

  let botHistory = [];
  let botBusy = false;
  let botStage = '';

  const hasLLM = () => !!(llmCfg.base && llmCfg.model && llmCfg.key);

  function syncBotMode() {
    const on = hasLLM();
    $('#botDot').className = 'live-dot' + (on ? ' on' : '') + (botBusy ? ' busy' : '');
    $('#botModeText').textContent = on
      ? (botBusy ? '正在组织语言…' : '已连接 · ' + llmLabel())
      : (botBusy ? '本地思考中…' : '本地模式');
    $('#botCfgBtn').textContent = on ? '模型设置' : '连接模型';
  }

  /* ---------- 轻量 markdown ---------- */
  function inlineMd(s) {
    return s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }

  function mdToHtml(src) {
    const lines = String(src || '').split('\n');
    let out = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) { out += '<div class="md-gap"></div>'; continue; }

      const head = line.match(/^\*\*(.+?)\*\*[:：]?$/);
      if (head) {
        out += '<b class="md-h">' + esc(head[1]) + '</b>';
        continue;
      }

      const li = line.match(/^[-·]\s+(.+)$/);
      if (li) {
        out += '<span class="md-li"><i>·</i>' + inlineMd(esc(li[1])) + '</span>';
        continue;
      }

      const num = line.match(/^(\d+)[.、)]\s+(.+)$/);
      if (num) {
        out += '<span class="md-li"><i>' + num[1] + '.</i>' + inlineMd(esc(num[2])) + '</span>';
        continue;
      }

      out += '<span class="md-p">' + inlineMd(esc(line)) + '</span>';
    }
    return out;
  }

  function scrollBot() {
    requestAnimationFrame(() => { botScroll.scrollTop = botScroll.scrollHeight; });
  }

  function botPushUser(text) {
    const div = document.createElement('div');
    div.className = 'msg user';
    div.innerHTML = '<div class="avatar">我</div><div class="bubble-col">' +
      '<div class="bubble">' + esc(text).replace(/\n/g, '<br>') + '</div></div>';
    botInner.appendChild(div);
    scrollBot();
  }

  function botPushAI(html) {
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML = '<div class="avatar">' + ICON.bot + '</div>' +
      '<div class="bubble-col"><div class="bubble ai"></div></div>';
    div.querySelector('.bubble').innerHTML = html;
    botInner.appendChild(div);
    scrollBot();
    return div.querySelector('.bubble');
  }

  function typeOut(bubble, text, done, opt) {
    opt = opt || {};
    let i = 0;
    const step = Math.max(3, Math.ceil(text.length / 70));
    const timer = setInterval(() => {
      i += step;
      bubble.innerHTML = mdToHtml(text.slice(0, i)) + '<span class="ai-typing-cursor"></span>';
      scrollBot();
      if (i >= text.length) {
        clearInterval(timer);
        bubble.innerHTML = mdToHtml(text);
        scrollBot();
        const col = bubble.parentNode;
        let b = null;
        if (col && !col.querySelector('.speak-btn')) b = speakRow(col, text, !!(text.length > 110 && col.querySelector('.coach')));
        if (!opt.silent) Vox.auto(text, b || (col && col.querySelector('.speak-btn')));
        if (done) done();
      }
    }, 20);
  }

  /* ---------- 系统提示词 ---------- */
  function buildSystem() {
    const p = profile;
    let s =
      '你是「心动参谋」，一位真诚派的恋爱顾问，专门帮' + (isF() ? '女生' : '男生') + '处理恋爱中的沟通与关系问题。\n\n' +
      '你的说话方式：\n' +
      '- 像朋友，不像老师。短句，不端着，不说「亲爱的」「兄弟」这类套近乎的话。\n' +
      '- 先判断局面，再给能直接发出去的原话，最后说别做什么。\n' +
      '- 每次最多给 3 条话术，每条前面标语气（真诚/温柔/幽默/成熟/俏皮）。\n' +
      '- 话术必须是口语，像微信里真会发出去的话，不是作文。\n' +
      '- 信息不够时，先问一个最关键的问题，不要硬猜。\n' +
      '- 你也会直接指出用户的问题，但不对用户本人作评判。\n\n' +
      '铁律（不可违背）：\n' +
      '- 绝不提供操控、打压、PUA、冷暴力、制造稀缺感、故意让对吃醋之类的建议。\n' +
      '- 如果用户的诉求是「怎么让她听话 / 离不开我 / 离不开我」，把话题拉回「怎么让她舒服、怎么让关系更稳」。\n' +
      '- 对方已经明确拒绝时，明确劝退，不要教用户继续纠缠。\n' +
      '- 不编造心理学研究、法律或医学建议。\n\n' +
      '回答格式（严格照此，全文控制在 320 字以内，不要 emoji）：\n' +
      '**局面**\n（一到两句，判断她真实的状态）\n\n' +
      '**可以这么说**\n- 真诚：……\n- 幽默：……\n\n' +
      '**别做**\n（一到两条）\n\n' +
      '**下一步**\n（一句可执行的话）';

    const facts = [];
    if (p.name) facts.push('她的称呼是「' + p.name + '」');
    if (p.birth) facts.push('她生日 ' + p.birth);
    if (p.likes) facts.push('她喜欢：' + p.likes);
    if (p.dislikes) facts.push('她的雷区：' + p.dislikes);
    if (p.recent) facts.push('她最近提过：' + p.recent);
    if (botStage) facts.push('两人阶段：' + STAGE_LABEL[botStage]);

    if (facts.length) {
      s += '\n\n已知信息（用得上就用，不要生硬地全部复述）：\n- ' + facts.join('\n- ');
    }
    return s.split('她').join(isF() ? '他' : '她');
  }

  const STAGE_LABEL = {
    '0': '刚认识，还没怎么聊',
    '1': '聊得来，但还没单独见过',
    '2': '见过面，有点暧昧',
    '3': '已经在一起'
  };

  const STAGE_ADVICE = {
    '0': '刚认识的阶段，别急着证明自己。把「让她回得来」做到，一周自然聊两三次就够。',
    '1': '这个阶段唯一的关键动作是「约出来」。聊得再好，不见面都是空的。',
    '2': '别再绕了，找机会把话说清楚。暧昧拖久了会烂掉。',
    '3': '在一起之后，重点从「追」变成「维持」。少讲道理，多做具体的事。'
  };

  const STAGE_WORDS = [
    { re: /刚加|刚认识|还没聊|不认识|不熟|加微信/, s: '0' },
    { re: /聊得来|还没见|没见面|没见过|网上聊/, s: '1' },
    { re: /见过|约会过|暧昧|一起出去|吃过饭/, s: '2' },
    { re: /在一起|女朋友|交往|对象|谈着/, s: '3' }
  ];

  /* ---------- 本地引擎 ---------- */
  let justNamed = '';

  function captureName(t) {
    if ((profile.name || '').trim()) return;
    const m = t.match(/她叫\s*([\u4e00-\u9fa5A-Za-z]{1,6})/);
    if (m) {
      profile.name = m[1];
      writeJSON(KEY_PROFILE, profile);
      syncHerPill();
      justNamed = m[1];
    }
  }

  function localReply(text) {
    const t = text.trim();
    justNamed = '';
    captureName(t);

    // 1. 在回答「你们到哪一步」这类追问
    if (t.length <= 14) {
      for (const w of STAGE_WORDS) {
        if (w.re.test(t)) {
          botStage = w.s;
          return '记下了：' + STAGE_LABEL[w.s] + '。\n\n' +
            '**这个阶段的关键**\n' + STAGE_ADVICE[w.s].split('她').join(isF() ? '他' : '她') + '\n\n' +
            '**接下来可以做的**\n- 把最近一次和' + peer() + '聊天的最后一句话贴给我，我帮你看' + peer() + '是在接还是在收。';
        }
      }
    }

    for (const w of STAGE_WORDS) {
      if (!botStage && w.re.test(t) && t.length < 60) { botStage = w.s; }
    }

    // 2. 匹配局面
    const matches = matchScenes(t);

    if (!matches.length) {
      if (t.length <= 5) {
        return '信息有点少，我怕给错方向。\n\n' +
          '**我想知道三件事**\n' +
          '- ' + peer() + '原话是怎么说的？（照抄就行）\n' +
          '- 你们现在到哪一步了？\n' +
          '- 你最怕的结果是什么？';
      }
      return '这句话我还没完全接住，但我可以先给你一个通用的判断框架。\n\n' +
        '**先分清是哪一类**\n' +
        '- ' + peer() + '是「不想说」，还是「不知道怎么说」？看' + peer() + '回你的长度，不是速度。\n' +
        '- 是这一件事的问题，还是攒了很久的问题？出现「每次」「从来」，就是后者。\n\n' +
        '**你可以补一句**\n- 「你这么说，我感觉你没说完。是我哪里没照顾到？」\n\n' +
        '**下一步**\n把' + peer() + '那句原话贴给我，越原样越好，我照着字面帮你拆。';
    }

    const sc = matches[0].scene;
    const name = (profile.name || '').trim();

    let out = '**局面**\n' + sc.diag + '\n\n';

    out += '**可以这么说**\n';
    sc.replies.slice(0, 3).forEach(r => {
      out += '- ' + TONES[r.tone].name + '：' + r.text + '\n';
    });
    out += '\n';

    out += '**别做**\n- ' + sc.avoid[0] + '\n';
    if (sc.avoid[1]) out += '- ' + sc.avoid[1] + '\n';
    out += '\n**下一步**\n' + sc.next;

    if (!botStage) {
      out += '\n\n顺便问一句：你们现在到哪一步了？刚认识、聊得来、还是已经见过面？这会影响我给的建议。';
    } else if (name && (profile.recent || '').trim()) {
      out += '\n\n另外，' + peer() + '最近提过「' + profile.recent.trim().slice(0, 24) + '」，可以拿这个开口。';
    }

    return out;
  }

  function localAnswer(v) {
    let r = localReply(v);
    if (justNamed) {
      r += '\n\n（「' + justNamed + '」这个名字我记下了，之后聊天我会直接用。）';
      justNamed = '';
    }
    return r;
  }

  /* ---------- 大模型 ---------- */
  function endpointOf(base) {
    const b = String(base || '').trim().replace(/\/+$/, '');
    if (/\/chat\/completions$/.test(b)) return b;
    return b + '/chat/completions';
  }

  async function streamLLM(messages, onDelta) {
    const url = endpointOf(llmCfg.base);
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + llmCfg.key
        },
        body: JSON.stringify({
          model: llmCfg.model,
          messages: messages,
          stream: true,
          temperature: 0.75
        })
      });
    } catch (e) {
      throw new Error('CORS_OR_NET');
    }

    if (!res.ok) {
      let detail = '';
      try { detail = (await res.text()).slice(0, 160); } catch (e) {}
      throw new Error('HTTP ' + res.status + (detail ? ' · ' + detail : ''));
    }

    if (!res.body || !res.body.getReader) {
      const j = await res.json();
      const c = j.choices && j.choices[0] && j.choices[0].message
        ? j.choices[0].message.content : '';
      if (c) onDelta(c);
      return;
    }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.indexOf('data:') !== 0) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') return;
        try {
          const j = JSON.parse(payload);
          const delta = j.choices && j.choices[0] && j.choices[0].delta;
          const c = delta && (delta.content || '');
          if (c) onDelta(c);
        } catch (e) { /* 忽略不完整的分片 */ }
      }
    }
  }

  /* ---------- 发送 ---------- */
  async function sendBot(text) {
    const v = (text != null ? text : botInput.value).trim();
    if (!v || botBusy) return;

    botPushUser(v);
    botInput.value = '';
    botInput.style.height = 'auto';
    captureName(v);
    botHistory.push({ role: 'user', content: v });
    if (botHistory.length > 24) botHistory = botHistory.slice(-24);

    botBusy = true;
    syncBotMode();
    const bubble = botPushAI('<span class="typing"><i></i><i></i><i></i></span>');
    bubble.innerHTML = '<div class="typing"><i></i><i></i><i></i></div>';

    try {
      if (hasLLM()) {
        const messages = [{ role: 'system', content: buildSystem() }].concat(botHistory);
        let acc = '';
        await streamLLM(messages, chunk => {
          acc += chunk;
          bubble.innerHTML = mdToHtml(acc) + '<span class="ai-typing-cursor"></span>';
          scrollBot();
        });
        bubble.innerHTML = mdToHtml(acc) + (acc ? '' : '（模型没有返回内容，检查一下模型名对不对）');
        botHistory.push({ role: 'assistant', content: acc });
        if (acc) {
          const txt = readTextOf(bubble);
          const b = speakRow(bubble.parentNode, txt);
          Vox.auto(txt, b);
        }
      } else {
        const reply = localAnswer(v);
        botHistory.push({ role: 'assistant', content: reply });
        typeOut(bubble, reply);
      }
    } catch (err) {
      const msg = String(err.message || err);
      let hint;
      if (msg === 'CORS_OR_NET') {
        hint = '连不上这个地址。常见原因：\n' +
          '- 这个服务不允许浏览器直连（跨域被拦），换一个支持 CORS 的中转地址；\n' +
          '- 地址填错了，正确格式类似 https://api.xxx.com/v1\n' +
          '- 网络或代理问题。\n\n' +
          '这段时间我先用本地模式回答你。';
      } else if (msg.indexOf('HTTP 401') === 0) {
        hint = 'Key 不对或已失效（401）。检查一下 API Key 有没有复制完整。';
      } else if (msg.indexOf('HTTP 404') === 0) {
        hint = '接口地址或模型名不对（404）。地址一般要带 /v1，模型名要和服务商一致。';
      } else if (msg.indexOf('HTTP 429') === 0) {
        hint = '请求太频繁或额度用完了（429）。';
      } else {
        hint = '请求失败：' + msg;
      }
      bubble.innerHTML = mdToHtml('**模型没连上**\n' + hint);
      // 降级到本地回答
      const fb = localAnswer(v);
      const b2 = botPushAI('');
      typeOut(b2, fb);
    } finally {
      botBusy = false;
      syncBotMode();
    }
  }

  /* ---------- 开场 ---------- */
  function bootBot(force) {
    if (!force && botInner.children.length) return;
    botInner.innerHTML = '';
    botHistory = [];

    const p = (profile.name || '').trim();
    let intro;
    if (hasLLM()) {
      intro = '连上了 ' + llmCfg.model + '。' +
        (p ? '「' + p + '」的档案我也带着。' : '') +
        '\n\n这次对话我会一直记着，你可以从任何一段说起——不用从头讲。' +
        '\n\n也可以点右上角「语音通话」，直接对着说，我念给你听。';
    } else {
      intro = '我是 AI 军师。和「军师对谈」不一样，这里可以随便聊，说得多乱都行。\n\n' +
        '**现在跑在本地模式**\n' +
        '我能听懂 18 类常见局面，会追问细节，也会记住这次对话。' +
        '想让我更聪明，点右上角「连接模型」，填一个你自己的 API 就行。\n\n' +
        '也可以点「语音通话」，直接对着说，我念给你听。\n\n' +
        '先从哪儿说起？';
    }

    const bubble = botPushAI('');
    typeOut(bubble, intro);
  }

  /* ---------- 输入交互 ---------- */
  let botComposing = false;
  botInput.addEventListener('compositionstart', () => { botComposing = true; });
  botInput.addEventListener('compositionend', () => { botComposing = false; });
  botInput.addEventListener('input', () => {
    botInput.style.height = 'auto';
    botInput.style.height = Math.min(botInput.scrollHeight, 130) + 'px';
  });
  botInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !botComposing) {
      e.preventDefault();
      sendBot();
    }
  });
  $('#botSend').addEventListener('click', () => sendBot());
  $('#botClearBtn').addEventListener('click', () => {
    if (botBusy) { toast('等我说完这句'); return; }
    bootBot(true);
    toast('对话已清空');
  });

  /* ---------- 配置弹窗 ---------- */
  const modal = $('#llmModal');

  function setTip(text, kind) {
    const t = $('#llmTip');
    t.textContent = text;
    t.className = 'modal-tip' + (kind ? ' ' + kind : '');
  }

  function setAdv(open) {
    $('#llmAdvBody').hidden = !open;
    $('#llmAdv').classList.toggle('open', open);
    $('#llmAdv').setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function renderProviders() {
    $('#llmGrid').innerHTML = LLM_PROVIDERS.map(p =>
      '<button type="button" class="llm-opt' + (p.id === llmPick ? ' on' : '') + '" data-p="' + p.id + '">' +
        '<span class="llm-logo" style="--c1:' + p.c1 + ';--c2:' + p.c2 + '">' + esc(p.letter) + '</span>' +
        '<span class="llm-opt-main"><b>' + esc(p.name) + '</b><em>' + esc(p.tag) + '</em></span>' +
        '<span class="llm-check" aria-hidden="true">✓</span>' +
      '</button>'
    ).join('');
  }

  /* 选中某一家：把地址、型号自动填进去，只留 Key 给用户填 */
  function selectProvider(id, focus) {
    const prev = llmPick;
    const p = providerOf(id) || LLM_PROVIDERS[0];

    // 离开「中转站」时，先把它手填的地址型号存成草稿，回来还能接着用
    if (prev === 'custom' && p.id !== 'custom') {
      llmCustom.base = $('#llmBase').value.trim();
      llmCustom.model = $('#llmModel').value.trim();
    }

    llmPick = p.id;
    $$('#llmGrid .llm-opt').forEach(b => b.classList.toggle('on', b.dataset.p === p.id));

    if (p.base) {
      $('#llmBase').value = p.base;
      $('#llmModel').value = p.model;
    } else {
      $('#llmBase').value = llmCustom.base || '';
      $('#llmModel').value = llmCustom.model || '';
    }

    const stepGet = $('#llmStepGet');
    const link = $('#llmGet');
    const isCustom = p.id === 'custom';

    if (p.get) {
      stepGet.hidden = false;
      link.href = p.get;
      link.innerHTML = '去 ' + esc(p.site) + ' 拿 Key<span class="llm-go">↗</span>';
    } else {
      stepGet.hidden = true;
    }

    $('#llmNumKey').textContent = p.get ? '3' : '2';
    $('#llmHint').textContent = p.hint || '';

    $('#llmAdvLabel').textContent = isCustom ? '必填：接口地址和模型名' : '高级：接口地址和模型名';
    $('#llmAdvNote').textContent = isCustom ? '中转站给你的那两项' : '已自动填好，一般不用改';

    setAdv(isCustom);

    if (focus) {
      const t = isCustom ? $('#llmBase') : $('#llmKey');
      try { t.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openModal() {
    renderProviders();
    const p = providerOf(llmPick) || LLM_PROVIDERS[0];
    if (p.base) { $('#llmBase').value = p.base; $('#llmModel').value = p.model; }
    else {
      $('#llmBase').value = llmCfg.base || '';
      $('#llmModel').value = llmCfg.model || '';
    }
    $('#llmKey').value = llmCfg.key || '';
    setTip('不填也能用——「本地模式」不需要 Key、不联网，只是回答没那么灵活。', '');
    modal.classList.add('show');
    selectProvider(llmPick);
  }

  function readForm() {
    return {
      provider: llmPick,
      base: $('#llmBase').value.trim(),
      model: $('#llmModel').value.trim(),
      key: $('#llmKey').value.trim()
    };
  }

  $('#llmGrid').addEventListener('click', e => {
    const b = e.target.closest('.llm-opt');
    if (!b) return;
    selectProvider(b.dataset.p, true);
    setTip(b.dataset.p === 'custom'
      ? '把中转站给你的接口地址、模型名填好，再把 Key 粘进来。'
      : '选好了就按上面第 2 步去官网拿 Key，拿到粘到第 3 步。', '');
  });

  $('#llmAdv').addEventListener('click', () => setAdv($('#llmAdvBody').hidden));

  $('#botCfgBtn').addEventListener('click', openModal);
  $('#llmClose').addEventListener('click', () => modal.classList.remove('show'));
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('show');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('show')) modal.classList.remove('show');
  });

  $('#llmReset').addEventListener('click', () => {
    llmCfg = Object.assign({}, DEFAULTS, { key: '' });
    writeJSON(KEY_LLM, llmCfg);
    $('#llmKey').value = '';
    setTip('已切回本地模式。不需要联网，也能正常用。', 'ok');
    syncBotMode();
    toast('已回到本地模式');
  });

  $('#llmSave').addEventListener('click', () => {
    const f = readForm();
    if (!f.key) {
      setTip('还差 API Key。按第 2 步去官网创建一串，复制过来粘在框里。', 'err');
      try { $('#llmKey').focus(); } catch (e) {}
      return;
    }
    if (!f.base || !f.model) {
      setAdv(true);
      setTip('接口地址和模型名也要填。选了「其它 / 中转站」就得自己填这两项。', 'err');
      return;
    }
    llmCfg = f;
    writeJSON(KEY_LLM, llmCfg);
    syncBotMode();
    setTip('已保存。回到对话里发一句话试试。', 'ok');
    setTimeout(() => modal.classList.remove('show'), 600);
    toast('已切换到 ' + (providerOf(f.provider) || {}).name);
  });

  async function testConn() {
    const f = readForm();
    if (!f.key) {
      setTip('先粘上 API Key 再测。', 'err');
      return false;
    }
    if (!f.base || !f.model) {
      setAdv(true);
      setTip('接口地址和模型名还是空的，填完再测。', 'err');
      return false;
    }
    setTip('正在连…大概几秒。', '');
    const backup = llmCfg;
    llmCfg = f;
    try {
      let got = '';
      await streamLLM([
        { role: 'system', content: '你是一个测试助手。' },
        { role: 'user', content: '只回复两个字：可以' }
      ], c => { got += c; });
      if (!got) {
        setTip('连上了，但模型没返回内容。多半是模型名写错了，点开「高级」检查一下。', 'err');
        llmCfg = backup;
        return false;
      }
      setTip('通了，模型回了：「' + got.trim().slice(0, 20) + '」。点「保存并启用」就能用了。', 'ok');
      return true;
    } catch (err) {
      const m = String(err.message || err);
      if (m === 'CORS_OR_NET') {
        setTip('这个地址不让网页直接访问（跨域被拦）。换成「硅基流动」这种允许浏览器直连的，或者用你自己的中转站。', 'err');
      } else if (m.indexOf('HTTP 401') === 0) {
        setTip('Key 不对（401）。可能复制时少了字符，或者刚创建还没生效，回官网重新复制一次。', 'err');
      } else if (m.indexOf('HTTP 404') === 0) {
        setTip('地址或模型名对不上（404）。点开「高级」，地址一般要以 /v1 结尾。', 'err');
      } else if (m.indexOf('HTTP 402') === 0) {
        setTip('账户没钱了（402）。先去官网充一点，多数平台 10 元起。', 'err');
      } else if (m.indexOf('HTTP 429') === 0) {
        setTip('调用太频繁或者额度用完了（429）。等一会儿再试。', 'err');
      } else {
        setTip('没连上：' + m, 'err');
      }
      llmCfg = backup;
      return false;
    }
  }

  $('#llmTest').addEventListener('click', () => { testConn(); });

  // 粘上 Key 就自动测一次，通了直接启用——不让用户多点一次
  $('#llmKey').addEventListener('paste', () => {
    setTimeout(() => {
      if (!$('#llmKey').value.trim()) return;
      testConn().then(ok => { if (ok) $('#llmSave').click(); });
    }, 80);
  });

  /* ---------- 对练室 ---------- */
  // 每条都是真会让对话掉分的东西，不是玄学
  const P_RED = [
    { re: /在吗|在么|在不在|睡了吗|忙吗/, cut: 16, tip: '「在吗」把自己放在等她批的位置，还逼她先表态。直接把事说了，她只需要回答事。' },
    { re: /多喝热水|多喝水|早点睡|注意身体|照顾好自己/, cut: 14, tip: '关心变成了养生口诀。她要的是具体动作，不是一句祝福。' },
    { re: /别想太多|想太多了|你想太多|别多想|别乱想/, cut: 22, tip: '「别想太多」的潜台词是「你的感受是错的」。她一听到这句，门就关了。' },
    { re: /呵呵/, cut: 18, tip: '「呵呵」在中文里早就不是笑了。' },
    { re: /随便|都行|看你|听你的|你觉得呢/, cut: 13, tip: '把决定权整个推给她，这不是体贴，是不承担。至少给一个你的倾向。' },
    { re: /我错了行了吧|算我错了|行行行|随你便|爱怎样怎样/, cut: 26, tip: '这是赌气，不是道歉。她要的是你懂她为什么难受，不是你先认输。' },
    { re: /你是我的|必须|不许|得听我的|只能听我/, cut: 26, tip: '控制欲的语言。这一句就会让她警觉。' },
    { re: /你是不是不喜欢我|你到底想怎样|为什么不回我|怎么不理我/, cut: 24, tip: '质问会让她立刻进入防御。想确认关系，用陈述句，别用审问句。' },
    { re: /哈哈$|^哈+$|嘿嘿$/, cut: 8, tip: '干笑一声就把球扔地上了。' }
  ];

  const P_TIME = /\d|周[一二三四五六日末]|明天|后天|今晚|周末|点半|早上|中午|晚上|下班/;
  const P_EMPATHY = /理解|确实|辛苦|听着|换我|难怪|不容易|难受|累|压力|烦/;
  const P_SELF = /我(也|上次|之前|最近|觉得|一般|平时|其实|这边|刚)/;
  const P_INVITE = /要不要|一起|出来|见个面|请你|带你|有空吗|约/;

  let prac = null;

  function buildPractice() {
    const grid = $('#personaGrid');
    grid.innerHTML = '';
    PRACTICE.personas.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'persona-card' + (i === 0 ? ' active' : '');
      b.dataset.pid = p.id;
      b.innerHTML =
        '<div class="pc-top"><span class="pc-av">' + esc(p.av) + '</span>' +
          '<span class="pc-name">' + esc(p.name) + '</span></div>' +
        '<div class="pc-tag">' + esc(p.tag) + '</div>' +
        '<p class="pc-desc">' + esc(p.desc) + '</p>' +
        '<div class="pc-diff"><span>难度</span><b>' + '●●●'.slice(0, p.difficulty) + '○○○'.slice(0, 3 - p.difficulty) + '</b></div>';
      b.addEventListener('click', () => {
        $$('.persona-card').forEach(x => x.classList.toggle('active', x === b));
      });
      grid.appendChild(b);
    });

    const row = $('#sceneRow');
    row.innerHTML = '';
    PRACTICE.scenes.forEach((s, i) => {
      const b = document.createElement('button');
      b.className = 'scene-chip' + (i === 0 ? ' active' : '');
      b.dataset.sid = s.id;
      b.innerHTML = '<b>' + esc(s.name) + '</b><span>' + esc(s.brief) + '</span>';
      b.addEventListener('click', () => {
        $$('.scene-chip').forEach(x => x.classList.toggle('active', x === b));
      });
      row.appendChild(b);
    });
  }

  function startPractice() {
    const pid = $('.persona-card.active').dataset.pid;
    const sid = $('.scene-chip.active').dataset.sid;
    const persona = PRACTICE.personas.find(p => p.id === pid);
    const scene = PRACTICE.scenes.find(s => s.id === sid);
    if (!persona || !scene) return;

    prac = { persona, scene, turn: 0, scores: [], tips: [], busy: false };

    $('#pracSetupWrap').style.display = 'none';
    $('#pracStage').classList.add('on');
    $('#pracAv').textContent = persona.av;
    $('#pracName').textContent = persona.name;
    $('#pracTag').textContent = persona.tag + ' · ' + scene.name;
    $('#pracLog').innerHTML = '';
    $('#pracInput').value = '';
    $('#pracProgress').textContent = '1 / 5';
    pocSayScene();
  }

  function pocSayScene() {
    pracPushBot('<div class="bubble" style="background:#FFFBF8;font-size:12.2px;color:#7A6C66">' +
      esc(prac.scene.brief) + '。' + peer() + '先开口了。</div>');
    pracPushHer(prac.persona.open[prac.scene.id]);
  }

  function pracScroll() {
    const sc = $('#pracScroll');
    requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; });
  }

  function pracPushBot(html) {
    const log = $('#pracLog');
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML = '<div class="avatar">' + ICON.bot + '</div><div class="bubble-col">' + html + '</div>';
    const col = div.querySelector('.bubble-col');
    const txt = readTextOf(col);
    const b = txt ? speakRow(col, txt, !!(txt.length > 110 && col.querySelector('.coach'))) : null;
    log.appendChild(div);
    pracScroll();
    Vox.auto(txt, b);
    return div;
  }

  function pracPushHer(text) {
    const log = $('#pracLog');
    const div = document.createElement('div');
    div.className = 'msg bot';
    if (!text) {
      div.innerHTML = '<div class="avatar">' + esc(prac.persona.av) + '</div>' +
        '<div class="bubble-col"><div class="bubble" style="color:#B3A29C;font-style:italic">（已读，没回）</div></div>';
    } else {
      div.innerHTML =
        '<div class="avatar">' + esc(prac.persona.av) + '</div>' +
        '<div class="bubble-col"><div class="bubble">' + esc(text) + '</div></div>';
    }
    const col = div.querySelector('.bubble-col');
    const b = text ? speakRow(col, text) : null;
    log.appendChild(div);
    pracScroll();
    if (text) Vox.auto(text, b);
  }

  function pracPushUser(text) {
    const log = $('#pracLog');
    const div = document.createElement('div');
    div.className = 'msg user';
    div.innerHTML = '<div class="avatar">我</div>' +
      '<div class="bubble-col"><div class="bubble">' + esc(text).replace(/\n/g, '<br>') + '</div></div>';
    log.appendChild(div);
    pracScroll();
  }

  function pracTyping() {
    const log = $('#pracLog');
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML = '<div class="avatar">' + esc(prac.persona.av) + '</div>' +
      '<div class="bubble-col"><div class="bubble" style="padding:12px 16px">' +
      '<div class="typing"><i></i><i></i><i></i></div></div></div>';
    log.appendChild(div);
    pracScroll();
    return div;
  }

  /* 打分：把一句回复拆成能说清楚的对错，不打玄学分 */
  function gradeReply(raw) {
    const bare = raw.replace(/[\s，。！？、,…~～,.!?"'“”‘’（）()]/g, '');
    let score = 52;
    const pros = [];
    const cons = [];

    const allTone = /^[嗯哦噢啊好的是吧哈呀诶]+$/.test(bare);
    if (allTone) {
      score -= 42;
      cons.push('这一条等于没说。她收到的信息是「我不太想聊」。');
    } else if (bare.length <= 2) {
      score -= 36;
      cons.push('太短。两三个字，她没法接，只能自己找话题——对话就是这么死的。');
    } else if (bare.length <= 6) {
      score -= 12;
      cons.push('有点短。短句可以，但至少要留一个钩子让她能顺着往下说。');
    } else if (raw.length > 140) {
      score -= 14;
      cons.push('太长了。一整屏压过去，她会有回复压力，最后只回你一个「哈哈」。');
    } else if (bare.length >= 12) {
      score += 9;
      pros.push('长度刚好——够说完一件事，又不至于让她觉得要写作文。');
    }

    P_RED.forEach(r => {
      if (r.re.test(raw)) { score -= r.cut; cons.push(r.tip); prac.tips.push(r.tip); }
    });

    const qm = (raw.match(/[？?]/g) || []).length;
    const hasSelf = /我/.test(raw);

    if (qm >= 2 && !hasSelf) {
      score -= 18;
      cons.push('连着问了两三个问题，像面试。她答完，你们还是陌生人。');
    }
    if (qm >= 1 && hasSelf) {
      score += 6;
      pros.push('既问了、也给了自己的——一来一回，这才叫聊天。');
    }
    if (qm === 0 && hasSelf && bare.length >= 10) {
      score -= 5;
      cons.push('你说了挺多，但没留话口。结尾加一句反问，她才接得住。');
    }

    if (P_TIME.test(raw)) {
      score += 8;
      pros.push('有具体时间。具体的东西才好答应，模糊的邀请只会被模糊地拒掉。');
    }
    if (P_EMPATHY.test(raw)) {
      score += 9;
      pros.push('先接住了她的情绪再谈事。这一步大多数人会跳过去。');
    }
    if (P_SELF.test(raw)) {
      score += 7;
      pros.push('你给了她一个具体的「你」，不是一句客套话。');
    }
    if (P_INVITE.test(raw) && P_TIME.test(raw)) {
      score += 8;
      pros.push('邀约带了时间和动作，她只需要回答去或不去，不用替你想方案。');
    }
    if (bare.length >= 5 && /[的吧啦呢啊嘛]/.test(bare)) {
      score += 2;
    }
    const emo = (raw.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length;
    if (emo >= 3) {
      score -= 10;
      cons.push('表情比字还多。她会觉得你在敷衍，或者在心虚。');
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    return { score, pros: pros.slice(0, 2), cons: cons.slice(0, 3) };
  }

  function gradeBand(s) {
    if (s >= 80) return 'hot';
    if (s >= 60) return 'warm';
    if (s >= 40) return 'cool';
    return 'cold';
  }

  function renderGrade(g) {
    const cls = g.score >= 80 ? 'hi' : (g.score >= 60 ? 'md' : 'lo');
    const word = g.score >= 80 ? '这一句她愿意接' :
      (g.score >= 60 ? '能聊，但没加分' : (g.score >= 40 ? '她会回，但会更短' : '这句会让她退一步'));

    let h = '<div class="prac-grade">' +
      '<div class="pg-top">' +
        '<span class="pg-score ' + cls + '">' + g.score + '</span>' +
        '<span class="pg-unit">/ 100</span>' +
        '<span class="pg-verdict ' + cls + '">' + word + '</span>' +
      '</div>';

    g.pros.forEach(p => {
      h += '<div class="pg-item good"><i>✓</i><span>' + esc(p) + '</span></div>';
    });
    g.cons.forEach(c => {
      h += '<div class="pg-item bad"><i>×</i><span>' + esc(c) + '</span></div>';
    });
    if (!g.pros.length) {
      h += '<div class="pg-item bad"><i>×</i><span>这一句没有一处是在给她东西——没有信息、没有情绪、也没有下一步。</span></div>';
    }

    const demo = prac.turn === 1
      ? prac.persona.demoOpen[prac.scene.id]
      : prac.persona.demo[Math.min(prac.turn - 2, 2)];
    const dlabel = g.score >= 80 ? '示范（你这句已达标，看思路就行）' : '示范 · 换一种说法她会接';
    h += '<div class="pg-demo"><b>' + dlabel + '</b>' + esc(demo) + '</div>';
    h += '</div>';
    return flip(h);
  }

  function pracSend() {
    if (!prac || prac.busy) return;
    const raw = $('#pracInput').value.trim();
    if (!raw) return;

    prac.busy = true;
    prac.turn += 1;
    $('#pracInput').value = '';
    $('#pracInput').style.height = 'auto';
    pracPushUser(raw);

    const g = gradeReply(raw);
    prac.scores.push(g.score);

    setTimeout(() => {
      pracPushBot(renderGrade(g));
      const band = gradeBand(g.score);
      const list = prac.persona.lines[band];
      // 分数越低，她回得越快、越短——真实关系里的规律
      const wait = band === 'hot' ? 1150 : (band === 'warm' ? 850 : 380);
      const typing = band === 'cold' ? null : pracTyping();
      setTimeout(() => {
        if (typing) typing.remove();
        const idx = Math.min(prac.turn - 1, list.length - 1);
        pracPushHer(list[idx]);
        $('#pracProgress').textContent = Math.min(prac.turn + 1, 5) + ' / 5';
        prac.busy = false;
        if (prac.turn >= 5) setTimeout(showFinal, 700);
      }, wait);
    }, 420);
  }

  function showFinal() {
    const avg = Math.round(prac.scores.reduce((a, b) => a + b, 0) / prac.scores.length);
    const best = Math.max.apply(null, prac.scores);
    const worst = Math.min.apply(null, prac.scores);

    let verdict, advice;
    if (avg >= 80) {
      verdict = '你已经会聊了';
      advice = '剩下的不是技巧问题，是敢不敢往前走的问题。你能让她舒服，那就别把话停在舒服的地方——该约就约。';
    } else if (avg >= 62) {
      verdict = '基本盘稳，收尾偏软';
      advice = '你能接住她，但很少主动把话题往「见面」上推。下次记住：每一轮对话都该有一个方向，聊天本身不是目的。';
    } else if (avg >= 42) {
      verdict = '能接，但接得太被动';
      advice = '她说什么你答什么，很少主动给东西。改一个习惯就行：每次回话，除了回应她，再塞一件「关于你」的具体的事进去。';
    } else {
      verdict = '你把劲儿使错地方了';
      advice = '不是你不会说话，是你把注意力全放在「怎么让她满意」上了。这种紧张她一定能感觉到。先把「我想说什么」放在「她会不会高兴」前面。';
    }

    const tipCount = {};
    prac.tips.forEach(t => { tipCount[t] = (tipCount[t] || 0) + 1; });
    const topTip = Object.keys(tipCount).sort((a, b) => tipCount[b] - tipCount[a])[0];

    let h = '<div class="prac-final">' +
      '<div class="pf-title">本局复盘 · ' + esc(prac.persona.name) + ' / ' + esc(prac.scene.name) + '</div>' +
      '<div class="pf-head"><span class="pf-num">' + avg + '</span>' +
        '<span class="pf-sub">平均分 · 最高 ' + best + ' · 最低 ' + worst + '</span></div>' +
      '<p class="pf-text"><b>' + verdict + '。</b>' + advice + '</p>';

    if (topTip) {
      h += '<p class="pf-text">你这一局最常犯的，是这个：<br>' + esc(topTip) + '</p>';
    }
    h += '<div class="pf-act">' +
      '<button class="btn-primary" id="pracAgain" style="height:38px;padding:0 18px;font-size:12.5px">换一个处境再来</button>' +
      '<button class="btn-ghost" id="pracReset" style="height:38px;padding:0 16px;font-size:12.5px">换个人</button>' +
      '</div></div>';

    pracPushBot(flip(h));

    $('#pracAgain').addEventListener('click', () => {
      const next = PRACTICE.scenes.filter(s => s.id !== prac.scene.id)[0];
      $('.scene-chip[data-sid="' + next.id + '"]').click();
      startPractice();
    });
    $('#pracReset').addEventListener('click', quitPractice);
    prac.busy = true;
  }

  function quitPractice() {
    prac = null;
    $('#pracStage').classList.remove('on');
    $('#pracSetupWrap').style.display = '';
  }

  function pracHint() {
    if (!prac) return;
    const tip = prac.turn === 0
      ? prac.persona.demoOpen[prac.scene.id]
      : prac.persona.demo[Math.min(prac.turn - 1, 2)];
    pracPushBot('<div class="bubble" style="background:#FBF7FF;font-size:12.2px;line-height:1.75;color:#6B5A72">' +
      '<b style="font-size:10px;letter-spacing:1.2px;color:#9A7BA8">照着这个思路，别照抄</b><br>' +
      esc(tip) + '</div>');
  }

  $('#pracStartBtn').addEventListener('click', startPractice);
  $('#pracQuit').addEventListener('click', quitPractice);
  $('#pracHint').addEventListener('click', pracHint);
  $('#pracSend').addEventListener('click', pracSend);
  $('#pracInput').addEventListener('input', e => autoGrow(e.target));
  $('#pracInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !composing) {
      e.preventDefault();
      pracSend();
    }
  });

  /* ---------- 初始化 ---------- */

  /* ---------- 封面与首屏（随身份变化） ---------- */
  const COVER = {
    m: {
      title: '别背话术<br><span class="grad">学会接住她</span>',
      sub: '她那句「没事」，可能是真没事，也可能是三天的冷战。<br>在你按下发送之前，先替你踩一遍雷。',
      marquee: ['开场白', '已读不回', '冷场', '哄人', '道歉', '邀约', '冷战', '吃醋', '表白', '见家长', '异地', '纪念日', '她说不舒服', '太久没联系'],
      creed: ['不教套路', '不卖万能句', '不催你表白', '只帮你看懂', '替你先踩雷', '练到能接住'],
      cards: [
        {
          av: '满', name: '小满', meta: '慢热型 · 第 3 轮', live: '正在拆解',
          her: '随便你吧，我困了', split: '你要发的', me: '那早点睡，明天还要上班',
          score: '32', verdict: '这句会让她退一步', why: '「早点睡」是把关心外包给一句口号',
          fix1: '困了就先睡。', fix2: '明天中午我叫你吃饭。'
        },
        {
          av: '夏', name: '林夏', meta: '会接话型 · 第 2 轮', live: '正在拆解',
          her: '今天好累啊', split: '你要发的', me: '那就早点休息',
          score: '41', verdict: '没错，但少了后半句', why: '她递的是情绪，你答的是作息',
          fix1: '累成这样还想听你说。', fix2: '先讲讲今天谁惹你了。'
        },
        {
          av: '琪', name: '周琪', meta: '忽冷忽热 · 第 5 轮', live: '正在拆解',
          her: '你都不问问我吃饭了没', split: '你要发的', me: '我在忙，等下说',
          score: '26', verdict: '这句会被算账', why: '「等下说」在她听来是「你不重要」',
          fix1: '忙完了。', fix2: '饭吃了吗，我先听你说。'
        }
      ],
      heroes: [
        { strong: '她突然变冷了', sub: '回得慢、话变短、不再反问', seed: '她最近回我消息越来越慢，经常隔半天才回一个嗯，是不是没兴趣了' },
        { strong: '第一句说什么', sub: '加到了微信，但不敢开口', seed: '刚加上微信，第一句话该说什么才不尴尬' },
        { strong: '她生气了哄不好', sub: '道过歉，但好像更冷了', seed: '我惹她生气了，道歉了她还是不理我，怎么办' }
      ]
    },
    f: {
      title: '别猜心思<br><span class="grad">看他怎么做</span>',
      sub: '他那句「我在忙」，可能是真忙，也可能是客气。<br>在你决定等多久之前，先看清他给的信号。',
      marquee: ['他回得很慢', '已读不回', '暧昧不明', '他到底怎么想', '见家长', '前任', '异地', '冷战', '该不该继续', '要不要先开口', '拒绝追求者', '催婚', '只在深夜找我', '忽冷忽热'],
      creed: ['不猜心思', '不教你钓', '不劝你将就', '只帮你看清', '替你划底线', '练到能开口'],
      cards: [
        {
          av: '泽', name: '阿泽', meta: '会聊型 · 第 3 轮', live: '正在拆解',
          her: '在干嘛呢，突然想找你说话', split: '你要发的', me: '在加班，等下说',
          score: '30', verdict: '这句会把他推远', why: '「等下说」把话关上了，他没位置可待',
          fix1: '加班到十点。', fix2: '十点我找你，别先睡。'
        },
        {
          av: '叙', name: '陈叙', meta: '忽冷忽热 · 第 4 轮', live: '正在拆解',
          her: '最近有点忙，回得慢', split: '你要发的', me: '没关系，你先忙',
          score: '38', verdict: '太懂事，等于放行', why: '你没问他忙到哪天，他就不用给答案',
          fix1: '忙完这阵告诉我一声。', fix2: '我等你到月底，别让我空等。'
        },
        {
          av: '野', name: '周野', meta: '暧昧不明 · 第 6 轮', live: '正在拆解',
          her: '我们这样挺好的吧', split: '你要发的', me: '那看你想要什么',
          score: '29', verdict: '这句把决定权推回去了', why: '他要的是你替他定，你反手把球扔回去',
          fix1: '不好。', fix2: '我要的是明确的关系，想清楚再找我。'
        }
      ],
      heroes: [
        { strong: '他突然冷下来了', sub: '回得慢、话变短、不再主动', seed: '他最近回我消息越来越慢，一天到晚只说在忙，是不是不想继续了' },
        { strong: '他到底是不是认真的', sub: '聊得挺好，但从没说过算什么', seed: '我们聊了一个多月，每天都会说话，但他从来没约过我，也没说过我们算什么' },
        { strong: '他只在深夜找我', sub: '白天消失，十一点半出现', seed: '他白天基本不回我，都是晚上十一点多才找我聊天，这算什么' }
      ]
    }
  };

  function renderCoverStats() {
    const items = [
      [SCENES.length, '类真实局面'],
      [PRACTICE.personas.length, '种人格对练'],
      [PATTERNS.length, '条潜台词'],
      [0, '条操控话术']
    ];
    $('#cvStats').innerHTML = items.map(i =>
      '<div><b>' + i[0] + '</b><span>' + i[1] + '</span></div>').join('');
  }

  /* ---------- 封面：案例自动轮播 ---------- */
  let cvAt = 0;
  let cvTimer = null;
  let cvHold = false;

  function coverCards() {
    const c = COVER[myGender];
    return (c.cards && c.cards.length) ? c.cards : (c.card ? [c.card] : []);
  }

  function cardHTML(c) {
    return '<div class="hv-inner">' +
      '<div class="hv-head">' +
        '<span class="hv-av">' + esc(c.av) + '</span>' +
        '<div class="hv-id"><b>' + esc(c.name) + '</b><i>' + esc(c.meta) + '</i></div>' +
        '<span class="hv-live"><span class="lv-dot"></span>' + esc(c.live) + '</span>' +
      '</div>' +
      '<div class="hv-bubble her">' + esc(c.her) + '</div>' +
      '<div class="hv-split"><span>' + esc(c.split) + '</span></div>' +
      '<div class="hv-bubble me">' + esc(c.me) + '</div>' +
      '<div class="hv-score">' +
        '<span class="hv-num">' + esc(c.score) + '</span>' +
        '<div class="hv-verdict"><b>' + esc(c.verdict) + '</b><span>' + esc(c.why) + '</span></div>' +
      '</div>' +
      '<div class="hv-fix"><i>换成这样说</i>' + esc(c.fix1) + '<em>' + esc(c.fix2) + '</em></div>' +
    '</div>';
  }

  function paintCoverDots() {
    const box = $('#hvDots');
    if (!box) return;
    box.innerHTML = coverCards().map((_, i) =>
      '<button class="hv-dot' + (i === cvAt ? ' on' : '') + '" data-i="' + i + '" aria-label="案例 ' + (i + 1) + '"></button>'
    ).join('');
  }

  let cvSwapTimer = null;

  function paintCoverCard(i, fade) {
    const list = coverCards();
    if (!list.length) return;
    cvAt = ((i % list.length) + list.length) % list.length;
    const card = $('#cvCard');
    if (!card) return;
    let inner = card.querySelector('.hv-inner');
    if (!inner) {
      card.innerHTML = '<div class="hv-inner"></div>';
      inner = card.querySelector('.hv-inner');
    }
    const html = cardHTML(list[cvAt]);
    clearTimeout(cvSwapTimer);
    if (fade && inner.innerHTML) {
      inner.classList.add('out');
      cvSwapTimer = setTimeout(() => {
        inner.innerHTML = html;
        inner.classList.remove('out');
        paintCoverDots();
      }, 260);
    } else {
      inner.innerHTML = html;
      inner.classList.remove('out');
      paintCoverDots();
    }
  }

  function coverLoop() {
    clearInterval(cvTimer);
    cvTimer = setInterval(() => {
      if (!document.body.classList.contains('is-home')) return;
      if (cvHold || document.hidden) return;
      if (coverCards().length < 2) return;
      paintCoverCard(cvAt + 1, true);
    }, 7000);
  }

  function renderCoverCard() {
    paintCoverCard(0, false);
    coverLoop();

    const vis = document.querySelector('.cv-visual');
    if (vis && !vis.dataset.bound) {
      vis.dataset.bound = '1';
      vis.addEventListener('mouseenter', () => { cvHold = true; });
      vis.addEventListener('mouseleave', () => { cvHold = false; });
    }
    const dots = $('#hvDots');
    if (dots && !dots.dataset.bound) {
      dots.dataset.bound = '1';
      dots.addEventListener('click', e => {
        const b = e.target.closest('.hv-dot');
        if (!b) return;
        paintCoverCard(parseInt(b.dataset.i, 10) || 0, true);
      });
    }
  }

  function renderMarquee() {
    const list = COVER[myGender].marquee;
    const join = arr => arr.map(t => '<span>' + esc(t) + '</span>').join('');
    const fwd = join(list);
    const credo = COVER[myGender].creed || list;
    const back = join(credo);
    const a = $('#mqTrack');
    const b = $('#mqTrack2');
    if (a) a.innerHTML = fwd + fwd;
    if (b) b.innerHTML = back + back;
  }

  function renderHeroCards() {
    const wrap = $('#heroCards');
    wrap.innerHTML = '';
    COVER[myGender].heroes.forEach(h => {
      const b = document.createElement('button');
      b.className = 'hero-card';
      b.dataset.seed = h.seed;
      b.innerHTML = '<strong>' + esc(h.strong) + '</strong><span>' + esc(h.sub) + '</span>';
      wrap.appendChild(b);
    });
  }

  function applyGender(g) {
    myGender = g === 'f' ? 'f' : 'm';
    writeJSON(KEY_GENDER, myGender);

    if (callOn) callStop(true);
    Vox.stop();

    const F = isF();
    SCENES = F ? SCENES_F : SCENES_M;
    PATTERNS = F ? PATTERNS_F : PATTERNS_M;
    CHECK_RULES = F ? CHECK_RULES_F : CHECK_RULES_M;
    ROADMAP = F ? ROADMAP_F : ROADMAP_M;
    TASKS = F ? TASKS_F : TASKS_M;
    QUICK_CHIPS = F ? QUICK_CHIPS_F : QUICK_CHIPS_M;
    PRACTICE = F ? PRACTICE_F : PRACTICE_M;

    const txt = GENDER_TEXT[myGender];
    $$('[data-g]').forEach(el => {
      const v = txt[el.getAttribute('data-g')];
      if (v != null) el.textContent = v;
    });
    $$('[data-ga]').forEach(el => {
      const v = txt[el.getAttribute('data-ga')];
      if (v != null) el.setAttribute('placeholder', v);
    });
    $$('[data-gh]').forEach(el => {
      const key = el.getAttribute('data-gh');
      const v = key === 'cvTitle' ? COVER[myGender].title
        : (key === 'cvSub' ? COVER[myGender].sub : null);
      if (v != null) el.innerHTML = v;
    });

    syncHerPill();
    renderCoverStats();
    renderCoverCard();
    renderMarquee();
    renderHeroCards();

    forgeSceneId = SCENES[0].id;
    forgeTone = 'all';
    buildForge();
    renderForgeResults();

    renderQuickChips();
    renderRoad();
    renderTask();

    chatInner.innerHTML = '';
    bootChat();

    prac = null;
    buildPractice();
    $('#pracStage').classList.remove('on');
    $('#pracSetupWrap').style.display = '';

    applyDecodeMode(decodeMode);

    $$('button[data-gender]').forEach(b => b.classList.toggle('active', b.dataset.gender === myGender));

    const meta = viewMeta(currentViewId);
    $('#viewTitle').textContent = meta[0];
    $('#viewHint').textContent = currentViewId === 'decode' ? decodeHintText(decodeMode) : meta[1];
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-gender]');
    if (!b || b.dataset.gender === myGender) return;
    applyGender(b.dataset.gender);
    toast(isF() ? '已切换到女生视角' : '已切换到男生视角');
  });

  /* ---------- 朗读：把回答念出来 ---------- */
  const KEY_VOX = 'xt_voice_out_v1';
  const SYN = window.speechSynthesis || null;

  const Vox = {
    on: readJSON(KEY_VOX, false) === true,
    voice: null,
    local: null,
    fell: false,
    queue: [],
    pending: [],
    idx: 0,
    cur: null,
    timer: null,
    cb: null,
    btn: null,
    rate: 1.03,

    boot() {
      if (!SYN) return;
      const load = () => {
        const all = (SYN.getVoices() || []).slice();
        if (!all.length) return;
        const zh = all.filter(v => /^zh/i.test(v.lang || ''));
        const pool = zh.length ? zh : all;
        const rank = v => {
          const n = String(v.name || '').toLowerCase();
          const l = String(v.lang || '').toLowerCase().replace('_', '-');
          let s = 0;
          if (l === 'zh-cn') s += 8;
          else if (l.indexOf('zh-cn') === 0) s += 4;
          if (/natural|online/.test(n)) s += 9;
          if (/xiaoxiao|晓晓/.test(n)) s += 6;
          if (/xiaoyi|晓伊|huihui|yaoyao|tingting|meijia|female/.test(n)) s += 2;
          if (v.localService) s += 2;
          if (/yunxi|yunjian|yunyang|kangkang|male/.test(n)) s -= 6;
          return s;
        };
        pool.sort((a, b) => rank(b) - rank(a));
        this.voice = pool[0] || null;
        this.local = pool.find(v => v.localService && /^zh-cn/i.test(v.lang || '')) || null;
      };
      load();
      try { SYN.addEventListener('voiceschanged', load); }
      catch (e) { SYN.onvoiceschanged = load; }
    },

    /* 去掉标记符号，只留能念出来的字 */
    clean(s) {
      return String(s == null ? '' : s)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\*\*|__|[*#`>|]/g, '')
        .replace(/^[ \t]*[-·•][ \t]*/gm, '')
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*[\r\n]+\s*/g, '\n')
        .replace(/\n{2,}/g, '\n')
        .trim();
    },

    /* 按句切开，长句再按逗号切，短句合并 */
    chunks(t) {
      const raw = String(t).split(/(?<=[。！？!?；;…\n])/);
      const out = [];
      let buf = '';
      const push = piece => {
        if (buf && (buf + piece).length > 62) { out.push(buf); buf = ''; }
        buf += piece;
      };
      raw.forEach(s => {
        const x = s.trim();
        if (!x) return;
        if (x.length > 70) {
          x.split(/(?<=[，,、：:])/).forEach(y => {
            const z = y.trim();
            if (z) push(z);
          });
        } else {
          push(x);
        }
      });
      if (buf) out.push(buf);
      return out.length ? out : [t];
    },

    busy() { return !!this.cb; },

    paintBtn(b, on) {
      if (!b) return;
      const sp = b.querySelector('span');
      if (sp) sp.textContent = on ? '停止' : (b.dataset.label || '听');
      const use = b.querySelector('use');
      if (use) use.setAttribute('href', on ? '#i-stop' : '#i-voice');
    },

    paint(btn) {
      if (this.btn && this.btn !== btn) {
        this.btn.classList.remove('on');
        this.paintBtn(this.btn, false);
      }
      this.btn = btn || null;
      if (btn) { btn.classList.add('on'); this.paintBtn(btn, true); }
      const sw = $('#voxSwitch');
      if (sw) sw.classList.toggle('speaking', !!btn);
    },

    stop(hard) {
      clearTimeout(this.timer);
      this.queue = [];
      this.idx = 0;
      this.cur = null;
      this.cb = null;
      if (hard !== false) this.pending = [];
      if (SYN) { try { SYN.cancel(); } catch (e) {} }
      this.paint(null);
    },

    speak(text, opt) {
      opt = opt || {};
      if (!SYN) {
        toast('这个浏览器不支持朗读，换成 Edge 或 Chrome');
        if (opt.onEnd) opt.onEnd();
        return;
      }
      this.stop();
      const t = this.clean(text);
      if (!t) { if (opt.onEnd) opt.onEnd(); return; }
      this.queue = this.chunks(t);
      this.idx = 0;
      this.cb = opt;
      this.paint(opt.btn || null);
      // cancel 之后立刻 speak 在部分浏览器会被丢掉，让出 90ms
      const self = this;
      setTimeout(() => { if (self.cb === opt) self.next(); }, 90);
    },

    next() {
      if (this.idx >= this.queue.length) { this.finish(); return; }
      const s = this.queue[this.idx++];
      const u = new SpeechSynthesisUtterance(s);
      try {
        if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; }
        else u.lang = 'zh-CN';
      } catch (e) {
        this.voice = null;
        try { u.voice = null; } catch (e2) {}
        u.lang = 'zh-CN';
      }
      u.rate = this.rate;
      u.pitch = 1.02;
      u.volume = 1;

      const me = u;
      u.onstart = () => {
        if (this.cb && this.cb.onSay) this.cb.onSay(s, this.idx - 1, this.queue.length);
      };
      u.onend = () => {
        if (this.cur !== me) return;
        this.cur = null;
        clearTimeout(this.timer);
        this.next();
      };
      u.onerror = e => {
        if (this.cur !== me) return;
        const k = e && e.error;
        if (k === 'interrupted' || k === 'canceled') return;
        this.cur = null;
        clearTimeout(this.timer);
        // 在线自然语音断了，退回本地语音把这句重说一遍
        if (!this.fell && this.voice && !this.voice.localService && this.local) {
          this.fell = true;
          this.voice = this.local;
          this.idx = Math.max(0, this.idx - 1);
        }
        this.next();
      };

      this.cur = me;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        if (this.cur !== me) return;
        this.cur = null;
        this.next();
      }, Math.max(2200, s.length * 250));

      try { SYN.speak(me); }
      catch (e) {
        this.cur = null;
        this.next();
      }
    },

    finish() {
      clearTimeout(this.timer);
      const cb = this.cb;
      this.cb = null;
      this.cur = null;
      this.queue = [];
      this.idx = 0;
      if (this.pending.length) {
        const nx = this.pending.shift();
        this.speak(nx.text, nx.opt);
        return;
      }
      this.paint(null);
      if (cb && cb.onEnd) cb.onEnd();
    },

    /* 自动播报：正在说的时候排队，不打断 */
    auto(text, btn) {
      if (!this.on || !SYN) return;
      const t = this.clean(text);
      if (!t) return;
      if (this.busy()) { this.pending.push({ text: t, opt: { btn: btn } }); return; }
      this.speak(t, { btn: btn });
    }
  };

  const KEY_VOX_HINT = 'xt_vox_hint_v1';

  function voxHintOnce() {
    if (Vox.on) return;
    if (readJSON(KEY_VOX_HINT, false)) return;
    writeJSON(KEY_VOX_HINT, true);
    setTimeout(() => {
      toast('想听答案？点气泡下面的「听」，顶栏「朗读」可以一直开着');
    }, 1500);
  }

  /* 把一段 HTML 变成能念的文字（去掉按钮、标签、表情） */
  function readTextOf(el) {
    if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('button,.chip,.speak-row,.typing,.mic-btn,script,style,[data-copy],[data-act],[data-jump]')
      .forEach(n => n.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  /* 在气泡下挂一个「听」按钮 */
  function speakRow(col, text, atTop) {
    const t = String(text || '').trim();
    if (!col || !t) return null;
    const row = document.createElement('div');
    row.className = 'speak-row' + (atTop ? ' top' : '');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'speak-btn';
    b.title = '把这段念出来';
    if (atTop) b.dataset.label = '听全文';
    b.innerHTML = '<svg><use href="#i-voice"/></svg><span>' + (atTop ? '听全文' : '听') + '</span>';
    b.addEventListener('click', () => {
      if (b.classList.contains('on')) { Vox.stop(); return; }
      Vox.speak(t, { btn: b });
    });
    row.appendChild(b);
    if (atTop) col.insertBefore(row, col.firstChild);
    else col.appendChild(row);
    return b;
  }

  function syncVoxSwitch() {
    const b = $('#voxSwitch');
    if (!b) return;
    b.classList.toggle('on', Vox.on);
    b.querySelector('use').setAttribute('href', Vox.on ? '#i-voice' : '#i-voice-off');
    b.title = Vox.on ? '自动朗读已开 · 点一下关掉' : '把回答念出来';
  }

  /* ---------- 语音输入 ---------- */
  const SR_API = window.SpeechRecognition || window.webkitSpeechRecognition;
  const MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.6" width="6" height="11.4" rx="3"/><path d="M5.2 11.6a6.8 6.8 0 0 0 13.6 0"/><path d="M12 18.4V21"/></svg>';
  const MIC_WAVE = '<span class="mi-wave" aria-hidden="true"><i></i><i></i><i></i></span>';

  let mrec = null;
  let mlive = null;
  let mpending = null;
  let mTimer = null;
  let mSilence = null;

  function micTitle() {
    return SR_API ? '语音输入 · 点一下开始，再点一下结束'
                  : '语音输入 · 当前浏览器不支持';
  }

  function micPaint(st, text) {
    const el = st.el;
    el.value = st.before + text + st.after;
    const pos = st.before.length + text.length;
    try { el.setSelectionRange(pos, pos); } catch (e) {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function micReset(st) {
    st.btn.classList.remove('listening');
    st.btn.setAttribute('aria-pressed', 'false');
    st.btn.title = micTitle();
    if (st.box) st.box.classList.remove('mic-live');
    if (st.tip) st.tip.textContent = st.tipText;
    clearTimeout(mSilence);
  }

  function micStop() {
    if (!mlive) return;
    mlive.manual = true;
    try { if (mrec) mrec.stop(); } catch (e) {}
    setTimeout(() => { if (mlive && mlive.manual) micEnd(); }, 800);
  }

  function micEnd() {
    if (!mlive) return;
    const st = mlive;
    mlive = null;
    clearTimeout(mTimer);
    clearTimeout(mSilence);
    micPaint(st, st.text);
    micReset(st);
    if (!st.text.trim() && !st.failed) toast('这次没听清，再说一次试试');
    if (mpending) {
      const nx = mpending;
      mpending = null;
      micStart(nx.el, nx.btn);
      return;
    }
    try { st.el.focus({ preventScroll: true }); } catch (e) {}
  }

  function micStart(el, btn) {
    if (!SR_API) {
      toast('这个浏览器不支持语音输入。先打字，或者按 Win + H 用系统听写');
      return;
    }
    if (mlive && mlive.btn === btn) { micStop(); return; }
    if (mlive) {
      mpending = { el, btn };
      micStop();
      return;
    }

    const a = el.selectionStart == null ? el.value.length : el.selectionStart;
    const b = el.selectionEnd == null ? a : el.selectionEnd;
    const box = btn.parentNode;
    mlive = {
      el, btn, box, tip: null, tipText: '',
      before: el.value.slice(0, a),
      after: el.value.slice(b),
      text: '', manual: false, failed: false, restarts: 0
    };

    const comp = btn.closest ? btn.closest('.composer-inner') : null;
    if (comp && comp.parentNode) {
      const tip = comp.parentNode.querySelector('.composer-tip');
      if (tip) {
        mlive.tip = tip;
        mlive.tipText = tip.textContent;
        tip.textContent = '正在听你说…说完再点一下麦克风结束';
      }
    }
    if (!mlive.tip) toast('开始听了，说完再点一下麦克风结束');

    btn.classList.add('listening');
    btn.setAttribute('aria-pressed', 'true');
    btn.title = '正在听…点一下结束';
    if (box && box.classList) box.classList.add('mic-live');

    mrec = new SR_API();
    mrec.lang = 'zh-CN';
    mrec.continuous = true;
    mrec.interimResults = true;
    mrec.maxAlternatives = 1;

    mrec.onresult = e => {
      if (!mlive) return;
      let tail = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const one = r[0] ? r[0].transcript : '';
        if (r.isFinal) mlive.text += one;
        else tail += one;
      }
      micPaint(mlive, mlive.text + tail);
      clearTimeout(mSilence);
      if (mlive.text) {
        mSilence = setTimeout(() => { if (mlive) micStop(); }, 2600);
      }
    };

    mrec.onerror = e => {
      if (!mlive || e.error === 'aborted') return;
      const map = {
        'not-allowed': '麦克风权限没打开。点地址栏左边的图标，把麦克风设为「允许」',
        'service-not-allowed': '系统禁止了麦克风。去 Windows 设置 → 隐私 → 麦克风 里打开',
        'no-speech': '没听到声音，靠近一点再说',
        'audio-capture': '没找到麦克风设备，检查一下耳机或输入设备',
        'network': '语音服务连不上。换成 Edge 通常就能用，先打字也完全没问题',
        'language-not-supported': '这个浏览器不支持中文识别，换成 Edge 试试'
      };
      mlive.failed = true;
      toast(map[e.error] || '语音识别出了点问题，先打字吧');
      micStop();
    };

    mrec.onend = () => {
      if (!mlive) return;
      if (!mlive.manual && !mlive.failed && mlive.restarts < 60) {
        mlive.restarts++;
        try { mrec.start(); return; } catch (e2) {}
      }
      micEnd();
    };

    try {
      mrec.start();
    } catch (e3) {
      toast('麦克风没启动起来，再点一次试试');
      mlive = null;
      micReset({ el, btn, box });
      return;
    }

    try { el.focus({ preventScroll: true }); } catch (e4) {}
    clearTimeout(mTimer);
    mTimer = setTimeout(() => { toast('先停一下，别一次说太久'); micStop(); }, 90000);
  }

  function makeMic(el, kind) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mic-btn';
    btn.innerHTML = MIC_SVG + MIC_WAVE;
    btn.title = micTitle();
    btn.setAttribute('aria-label', '语音输入');
    btn.setAttribute('aria-pressed', 'false');
    if (!SR_API) btn.classList.add('na');
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      micStart(el, btn);
    });
    return btn;
  }

  const MIC_TARGETS = [
    ['#chatInput', 'composer'],
    ['#botInput', 'composer'],
    ['#pracInput', 'composer'],
    ['#decodeInput', 'inline'],
    ['#pName', 'field'],
    ['#pBirth', 'field'],
    ['#pLikes', 'field'],
    ['#pDislikes', 'field'],
    ['#pRecent', 'field']
  ];

  function initVoice() {
    MIC_TARGETS.forEach(pair => {
      const el = $(pair[0]);
      if (!el || el.dataset.mic === '1') return;
      el.dataset.mic = '1';
      const kind = pair[1];
      const btn = makeMic(el, kind);

      if (kind === 'field') {
        const wrap = document.createElement('div');
        wrap.className = 'mic-field';
        el.parentNode.insertBefore(wrap, el);
        wrap.appendChild(el);
        wrap.appendChild(btn);
        return;
      }

      const anchor = el.parentNode.querySelector(kind === 'inline' ? '.btn-run' : '.send-btn');
      if (anchor) el.parentNode.insertBefore(btn, anchor);
      else el.parentNode.appendChild(btn);
    });
  }

  /* ---------- 语音通话（像打个电话那样聊） ---------- */
  const callEl = $('#call');
  const callPill = $('#callPill');
  const callBtn = $('#botCallBtn');
  const callMute = $('#callMuteBtn');
  const callBreak = $('#callBreakBtn');
  const callHang = $('#callHangBtn');
  const callStateEl = $('#callState');
  const callMeEl = $('#callMe');
  const callAIEl = $('#callAI');

  let callOn = false;
  let callMuted = false;
  let callPhase = 'idle';
  let callRec = null;
  let callText = '';
  let callSil = null;
  let callHold = true;
  let callNo = 0;
  let callT0 = 0;
  let callTick = null;
  let callIdle = null;

  const CALL_TIP = {
    connecting: '正在接通…',
    listening: '我在听，慢慢说',
    hearing: '听到了，继续说',
    thinking: '让我想一下…',
    speaking: '正在说',
    muted: '已静音，点一下麦克风继续',
    idle: ''
  };

  const CALL_PILL = {
    connecting: '接通中',
    listening: '在听',
    hearing: '在听',
    thinking: '思考中',
    speaking: '在说',
    muted: '已静音'
  };

  function callPhaseSet(p, txt) {
    callPhase = p;
    callEl.dataset.phase = p;
    if (callStateEl) {
      callStateEl.textContent = txt == null ? (CALL_TIP[p] || '') : txt;
      callStateEl.classList.toggle('err', p === 'error');
    }
    const label = callBreak.querySelector('span');
    if (label) label.textContent = p === 'speaking' ? '插话' : '说完了';
    const use = callBreak.querySelector('use');
    if (use) use.setAttribute('href', p === 'speaking' ? '#i-voice' : '#i-check');
    if (callPill.classList.contains('on')) {
      $('#callPillTxt').textContent = CALL_PILL[p] || '通话中';
    }
  }

  function callTimer() {
    const s = Math.max(0, Math.floor((Date.now() - callT0) / 1000));
    $('#callTimer').textContent =
      String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function callRecKill() {
    const r = callRec;
    callRec = null;
    if (!r) return;
    try {
      r.onresult = null; r.onerror = null; r.onend = null;
      r.abort();
    } catch (e) {}
  }

  /* 打开麦克风持续听；base 是已经确定的文字，断了重开时接着累加 */
  function callMic(base) {
    if (!callOn || callMuted) return;
    callRecKill();
    callHold = false;

    const no = ++callNo;
    const r = new SR_API();
    callRec = r;
    r.lang = 'zh-CN';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;

    let final = base || '';

    r.onresult = e => {
      if (callRec !== r || no !== callNo) return;
      let tail = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const one = res[0] ? res[0].transcript : '';
        if (res.isFinal) final += one;
        else tail += one;
      }
      callText = (final + tail).replace(/\s+/g, ' ').trim();
      if (!callText) return;
      callMeEl.textContent = callText;
      if (callPhase !== 'hearing') callPhaseSet('hearing');
      clearTimeout(callIdle);
      clearTimeout(callSil);
      callSil = setTimeout(callCommit, 1250);
    };

    r.onerror = e => {
      if (callRec !== r || no !== callNo) return;
      const k = e.error;
      if (k === 'no-speech' || k === 'aborted') return;
      if (k === 'not-allowed' || k === 'service-not-allowed') {
        callPhaseSet('error', '麦克风被挡住了，允许之后再打给我');
        toast('麦克风权限没打开。点地址栏左边的图标，允许麦克风再试');
        callStop(true);
        return;
      }
      if (k === 'network') { callPhaseSet('error', '语音识别连不上，稍等一下'); return; }
      if (k === 'audio-capture') { callPhaseSet('error', '没找到麦克风设备'); return; }
    };

    r.onend = () => {
      if (callRec !== r || no !== callNo) return;
      if (!callOn || callHold || callMuted) return;
      if (callPhase !== 'listening' && callPhase !== 'hearing') return;
      const keep = callText;
      setTimeout(() => {
        if (callOn && callRec === r && !callHold && !callMuted &&
            (callPhase === 'listening' || callPhase === 'hearing')) {
          callMic(keep);
        }
      }, 240);
    };

    clearTimeout(callIdle);
    callIdle = setTimeout(() => {
      if (callOn && !callMuted && callPhase === 'listening') {
        callPhaseSet('listening', '我还在，慢慢组织语言');
      }
    }, 14000);

    try { r.start(); }
    catch (e) {
      setTimeout(() => { if (callOn && callRec === r) callMic(final); }, 400);
    }
  }

  function callListen() {
    if (!callOn || callMuted) return;
    callText = '';
    callPhaseSet('listening');
    callMic('');
  }

  /* 用户说完了 */
  function callCommit() {
    if (!callOn) return;
    const t = String(callText || '').trim();
    clearTimeout(callSil);
    callHold = true;
    callRecKill();
    if (t.replace(/[，。！？、,.!?\s]/g, '').length < 2) { callListen(); return; }
    callMeEl.textContent = t;
    callAsk(t);
  }

  function callCapReset() {
    callAIEl.innerHTML = '';
    callAIEl.scrollTop = 0;
  }

  function callCapWrite(text, streaming) {
    if (streaming) {
      callAIEl.textContent = text;
    }
    callAIEl.scrollTop = callAIEl.scrollHeight;
  }

  async function callAsk(t) {
    callPhaseSet('thinking');
    callCapReset();
    botPushUser(t);
    botHistory.push({ role: 'user', content: t });
    if (botHistory.length > 24) botHistory = botHistory.slice(-24);

    let acc = '';
    let bubble = null;

    try {
      if (hasLLM()) {
        bubble = botPushAI('<div class="typing"><i></i><i></i><i></i></div>');
        const talkSys = buildSystem() +
          '\n\n【注意：现在是在打电话】对方是用嘴说的，你也只能用嘴回答。' +
          '要求：口语，短句，总共不超过 90 个字，最多 3 句话；' +
          '不要分点、不要小标题、不要「第一步第二步」、不要括号里的补充说明、不要表情符号。' +
          '先给结论，再给一句能直接说出口的话。';
        await streamLLM([{ role: 'system', content: talkSys }].concat(botHistory), chunk => {
          acc += chunk;
          bubble.innerHTML = mdToHtml(acc) + '<span class="ai-typing-cursor"></span>';
          callCapWrite(acc, true);
        });
        bubble.innerHTML = mdToHtml(acc);
        if (!acc.trim()) acc = '模型这次没说话，你再说一遍，我重新接。';
      } else {
        acc = localAnswer(t);
        bubble = botPushAI(mdToHtml(acc));
      }
    } catch (err) {
      const m = String(err && err.message ? err.message : err);
      let hint = '模型没连上，我先用本地的方式答你。';
      if (m.indexOf('HTTP 401') === 0) hint = 'Key 不对，先换一个能用的 Key。';
      else if (m.indexOf('HTTP 404') === 0) hint = '模型名或地址不对，回头在设置里改一下。';
      else if (m.indexOf('HTTP 429') === 0) hint = '额度不够或者太频繁了。';
      acc = localAnswer(t);
      bubble = botPushAI(mdToHtml('**' + hint + '**\n' + acc));
      acc = hint + acc;
    }

    if (!callOn) return;
    if (bubble) speakRow(bubble.parentNode, readTextOf(bubble));
    botHistory.push({ role: 'assistant', content: acc });
    botBusy = false;
    syncBotMode();
    callSay(acc);
  }

  /* 念出来，同时把字幕一句一句推上去 */
  function trimTalk(text, max) {
    const t = String(text || '').replace(/[#*>`]/g, '').replace(/\n+/g, ' ').trim();
    if (t.length <= max) return t;
    const sents = t.split(/(?<=[。！？!?；;])/);
    let out = '';
    for (const s of sents) {
      if ((out + s).length > max) break;
      out += s;
    }
    return out || t.slice(0, max);
  }

  function callSay(text) {
    const body = trimTalk(text, 320);
    if (!body) { callListen(); return; }

    callPhaseSet('speaking');
    callCapReset();

    const line = document.createElement('div');
    line.className = 'cc-s';
    callAIEl.appendChild(line);

    // 没有语音合成就只能看字幕，也照样往下走
    if (!SYN) {
      line.textContent = body;
      setTimeout(() => { if (callOn) callListen(); }, 1400);
      return;
    }

    let spoke = false;
    setTimeout(() => {
      if (!spoke && callOn && !callAIEl.textContent.trim()) callAIEl.textContent = body;
    }, 900);

    Vox.speak(body, {
      onSay: s => {
        spoke = true;
        const last = callAIEl.lastElementChild;
        if (last && last.textContent.trim()) {
          last.classList.add('past');
          const nx = document.createElement('div');
          nx.className = 'cc-s';
          nx.textContent = s;
          callAIEl.appendChild(nx);
        } else if (last) {
          last.textContent = s;
        }
        callAIEl.scrollTop = callAIEl.scrollHeight;
      },
      onEnd: () => {
        if (!callOn) return;
        if (callMuted) { callPhaseSet('muted'); return; }
        callListen();
      }
    });
  }

  function callStart() {
    if (!SR_API) { toast('这个浏览器不支持语音通话，换成 Edge 或 Chrome'); return; }
    if (callOn) { callShow(true); return; }

    callOn = true;
    callMuted = false;
    callText = '';
    callHold = true;
    callRecKill();
    callEl.classList.add('on');
    callPill.classList.remove('on');
    document.body.classList.add('call-mode');

    callMute.classList.remove('off');
    callMute.querySelector('span').textContent = '静音';
    callMute.querySelector('use').setAttribute('href', '#i-mic-off');
    callMeEl.textContent = '直接说就行，我在听';
    callCapReset();
    $('#callWho').textContent = '心动参谋';

    callT0 = Date.now();
    $('#callTimer').textContent = '00:00';
    clearInterval(callTick);
    callTick = setInterval(callTimer, 1000);

    const name = (profile.name || '').trim();
    const hello = hasLLM()
      ? '喂，我在。' + (name ? '「' + name + '」的事我都记着。' : '') + '有什么想不通的，直接说，别在脑子里彩排。'
      : '喂，我在。现在是本地模式，也能聊。有什么想不通的，直接说，别在脑子里彩排。';

    callPhaseSet('connecting');
    callSay(hello);
  }

  function callStop(silent) {
    const was = callOn;
    callOn = false;
    callHold = true;
    clearTimeout(callSil);
    clearInterval(callTick);
    callRecKill();
    clearTimeout(callIdle);
    Vox.stop();
    callEl.classList.remove('on');
    callEl.dataset.phase = '';
    callPill.classList.remove('on');
    document.body.classList.remove('call-mode');
    callPhase = 'idle';
    if (was && !silent) toast('通话结束 · 刚才说的都在聊天记录里');
  }

  function callShow(show) {
    if (show) {
      callEl.classList.add('on');
      callPill.classList.remove('on');
    } else {
      callEl.classList.remove('on');
      if (callOn) callPill.classList.add('on');
    }
  }

  function callMuteToggle() {
    callMuted = !callMuted;
    callMute.classList.toggle('off', callMuted);
    callMute.querySelector('span').textContent = callMuted ? '已静音' : '静音';
    callMute.querySelector('use').setAttribute('href', callMuted ? '#i-mic' : '#i-mic-off');

    if (callMuted) {
      callHold = true;
      callRecKill();
      clearTimeout(callSil);
      if (callPhase !== 'speaking' && callPhase !== 'thinking') callPhaseSet('muted');
    } else if (callPhase === 'muted') {
      callListen();
    }
  }

  function callInterrupt() {
    if (callPhase === 'speaking') {
      Vox.stop();
      callListen();
      return;
    }
    if (callPhase === 'listening' || callPhase === 'hearing') callCommit();
  }

  function initCall() {
    if (!callEl || !callBtn) return;

    callBtn.addEventListener('click', callStart);
    callHang.addEventListener('click', () => callStop());
    callMute.addEventListener('click', callMuteToggle);
    callBreak.addEventListener('click', callInterrupt);
    $('#callMiniBtn').addEventListener('click', () => callShow(false));
    callPill.addEventListener('click', () => callShow(true));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && callOn) callShow(false);
    });
  }

  function init() {
    applyGender(myGender);
    bootBot();
    syncBotMode();
    fillProfile();
    initVoice();

    Vox.boot();
    syncVoxSwitch();
    initCall();

    const vs = $('#voxSwitch');
    if (vs) {
      vs.addEventListener('click', () => {
        Vox.on = !Vox.on;
        writeJSON(KEY_VOX, Vox.on);
        syncVoxSwitch();
        if (!Vox.on) {
          Vox.stop();
          toast('自动朗读已关 · 想听时点每条下面的「听」');
          return;
        }
        Vox.speak('好，以后每个回答，我都念给你听。', {});
        toast('自动朗读已开 · 每条回答都会念出来');
      });
    }
  }

  init();
})();

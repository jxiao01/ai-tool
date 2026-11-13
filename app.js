/* H5 长图生成器 · 精简版
 * 数据模型：doc = { theme, header, blocks[], footer }
 * 左侧表单改 doc → 右侧按模板自动排版 → html2canvas 导出 2250px 宽长图
 */
(() => {
  'use strict';

  // ---------- 小工具 ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
  const uid = () => Math.random().toString(36).slice(2, 9);
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  const POSTER_W = 1125;
  const EXPORT_SCALE = 2; // 导出 2250px 宽

  // ---------- 风格模板 ----------
  const THEMES = {
    // 原版：与最初定稿的 H5 长图一致（白底 + 盾牌头图 + 浅蓝渐变标题条）
    blue: {
      name: '原版蓝',
      swatch: 'linear-gradient(160deg,#cfe4fb,#ffffff)', chip: 'linear-gradient(rgba(74,141,248,.35),rgba(74,141,248,.2))',
      topImg: '顶部背景.png', bottomImg: '底部背景.png',
      vars: {},
    },
    // 以下为同一版式的换色版本：排版、字号、间距完全一致，只换颜色
    red: {
      name: '换色 · 红',
      swatch: 'linear-gradient(160deg,#ffdfe4,#ffffff)', chip: 'linear-gradient(rgba(255,36,66,.35),rgba(255,36,66,.2))',
      vars: { '--accent': '#ff2442', '--bar-a': 'rgba(255,36,66,.10)', '--bar-b': 'rgba(255,36,66,.05)', '--page': '#fffafa' },
      decos: [
        { x: 640, y: -260, s: 760, c: 'rgba(255,36,66,.07)' },
        { x: -240, y: 420, s: 520, c: 'rgba(255,36,66,.05)' },
      ],
    },
    orange: {
      name: '换色 · 橙',
      swatch: 'linear-gradient(160deg,#ffe6cc,#ffffff)', chip: 'linear-gradient(rgba(255,122,26,.4),rgba(255,122,26,.22))',
      vars: { '--accent': '#f26b0f', '--bar-a': 'rgba(255,122,26,.12)', '--bar-b': 'rgba(255,122,26,.06)', '--page': '#fffcf8' },
      decos: [
        { x: -200, y: -240, s: 720, c: 'rgba(255,170,90,.14)' },
        { x: 760, y: 300, s: 440, c: 'rgba(255,122,26,.06)' },
      ],
    },
    dark: {
      name: '换色 · 深',
      swatch: 'linear-gradient(160deg,#1c2a55,#0b1226)', chip: 'linear-gradient(rgba(124,192,255,.4),rgba(124,192,255,.2))',
      vars: { '--accent': '#7cc0ff', '--bar-a': 'rgba(124,192,255,.18)', '--bar-b': 'rgba(124,192,255,.08)', '--page': '#0b1226', '--title': '#ffffff', '--sub': '#b8c4e0', '--text': '#c9d3ea', '--bar-text': '#ffffff' },
      decos: [
        { x: 640, y: -260, s: 760, c: 'rgba(80,130,255,.16)' },
        { x: -260, y: 520, s: 560, c: 'rgba(120,90,255,.10)' },
      ],
    },
  };

  const BLOCK_TYPES = { text: '文字', list: '列表', image: '图片' };

  function sampleDoc() {
    return {
      v: 2,
      theme: 'blue',
      header: {
        logo: '资源 4.png',
        title: '安全风控平台部\n限时激励等你来拿！',
        subtitle: '邀你共建坚不可摧的安全长城！\n加入我们的专业团队！',
        bg: null, // null = 用风格自带头图；'' = 不要头图；其它 = 自定义图片
        height: 1670,
      },
      blocks: [
        {
          id: uid(), type: 'text', title: '团队介绍', align: 'left',
          body: '小红书安全风控平台部主要负责公司内安全全、业务风控、信息安全的打通和建设及各风险管理工作。我们通过AI建模、大数据、情报及防御体系整合多模块交叉支持整体安全风控平台，致力以亿级用户和内容生态保障社区环境，同时保障系统架构的业务弹性与稳定性。除与通用安全防护密切协作外，内容安全算法工程团队在同时也支撑公司广告、生态部门平台输出，已成整体社区的内容安全核心队伍。',
        },
        {
          id: uid(), type: 'list', title: '岗位内容', style: 'center',
          items: '内容安全算法工程师 - 大模型/商业化大模型方向\n内容安全算法工程师 - 人脸方向\n内容安全算法工程师 - OCR方向\n内容安全算法工程师 - NLP方向\n🔥 资深研发工程师 - 业务风控方向\nAndroid逆向开发工程师\n风控算法工程师\n风控策略产品',
        },
        {
          id: uid(), type: 'list', title: '岗位内容', style: 'center',
          items: '内容安全算法工程师 - 大模型/商业化大模型方向\n内容安全算法工程师 - 人脸方向\n内容安全算法工程师 - OCR方向\n内容安全算法工程师 - NLP方向\n🔥 资深研发工程师 - 业务风控方向\nAndroid逆向开发工程师\n风控算法工程师\n风控策略产品',
        },
      ],
      footer: {
        show: true,
        title: '扫码投递',
        qr: '二维码.png',
        text: '扫码投递,锁定资格!\n欢迎发送简历至薇恩\nweien4@xiaohongshu.com\n(主题:安全风控团队+姓名+岗位)\n推荐有奖,欢迎咨询',
      },
    };
  }

  function blankDoc(theme) {
    return {
      v: 2,
      theme: theme || 'blue',
      header: { logo: '', title: '在这里写主标题', subtitle: '一句话副标题', bg: null, height: 1670 },
      blocks: [{ id: uid(), type: 'text', title: '第一段标题', align: 'left', body: '在左侧输入正文内容。' }],
      footer: { show: true, title: '联系我们', qr: '', text: '在这里写联系方式' },
    };
  }

  function newBlock(type) {
    if (type === 'list') return { id: uid(), type, title: '列表标题', style: 'center', items: '第一条\n第二条\n第三条' };
    if (type === 'image') return { id: uid(), type, title: '', src: '', caption: '' };
    return { id: uid(), type: 'text', title: '段落标题', align: 'left', body: '在这里输入正文。' };
  }

  // ---------- 状态 ----------
  let doc = sampleDoc();
  const assets = {}; // id -> dataURL（上传的图片）
  const collapsed = new Set();
  let selKey = null;

  const resolveSrc = (src) => {
    if (!src) return '';
    if (src.startsWith('asset:')) return assets[src.slice(6)] || '';
    if (src.startsWith('data:') || /^https?:/.test(src)) return src;
    return encodeURI(src);
  };
  const theme = () => THEMES[doc.theme] || THEMES.blue;
  const headerBg = () => (doc.header.bg === null ? (theme().topImg || '') : doc.header.bg);
  const findBlock = (id) => doc.blocks.find((b) => b.id === id);

  // ---------- 存储（IndexedDB） ----------
  const DB = {
    _db: null,
    open() {
      if (this._db) return Promise.resolve(this._db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('h5simple', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this._db = r.result; res(this._db); };
        r.onerror = () => rej(r.error);
      });
    },
    async get(k) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const q = db.transaction('kv').objectStore('kv').get(k);
        q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
      });
    },
    async set(k, v) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const t = db.transaction('kv', 'readwrite');
        t.objectStore('kv').put(v, k);
        t.oncomplete = () => res(); t.onerror = () => rej(t.error);
      });
    },
  };

  function usedAssetIds(d) {
    const ids = new Set();
    JSON.stringify(d).replace(/asset:([a-z0-9]+)/g, (_, id) => ids.add(id));
    return ids;
  }

  const saveStatus = $('#saveStatus');
  const saveNow = async () => {
    try {
      const keep = {};
      usedAssetIds(doc).forEach((id) => { if (assets[id]) keep[id] = assets[id]; });
      await DB.set('current', { doc, assets: keep, savedAt: Date.now() });
      saveStatus.textContent = '已自动保存';
    } catch (e) {
      console.warn(e);
      saveStatus.textContent = '保存失败（浏览器存储不可用）';
    }
  };
  const saveSoon = debounce(saveNow, 500);

  // ---------- 撤销 / 重做 ----------
  const hist = { past: [], present: null, future: [] };
  function snapshot() {
    const s = JSON.stringify(doc);
    if (s === hist.present) return;
    if (hist.present !== null) hist.past.push(hist.present);
    if (hist.past.length > 80) hist.past.shift();
    hist.present = s;
    hist.future = [];
    updateHistBtns();
  }
  const snapshotSoon = debounce(snapshot, 600);

  function commit() { // 结构性改动：立刻记一步
    snapshot();
    saveStatus.textContent = '保存中…';
    saveSoon();
  }
  function touched() { // 打字类改动：停顿后记一步
    saveStatus.textContent = '保存中…';
    snapshotSoon();
    saveSoon();
    $('#undoBtn').disabled = false;
  }
  function undo() {
    snapshot();
    if (!hist.past.length) return;
    hist.future.push(hist.present);
    hist.present = hist.past.pop();
    doc = JSON.parse(hist.present);
    afterRestore();
  }
  function redo() {
    if (!hist.future.length) return;
    hist.past.push(hist.present);
    hist.present = hist.future.pop();
    doc = JSON.parse(hist.present);
    afterRestore();
  }
  function afterRestore() {
    renderEditor();
    renderPoster();
    updateHistBtns();
    saveSoon();
  }
  function updateHistBtns() {
    $('#undoBtn').disabled = !hist.past.length && hist.present === JSON.stringify(doc);
    $('#redoBtn').disabled = !hist.future.length;
  }

  // ---------- 长图渲染 ----------
  const poster = $('#poster');
  function renderPoster() {
    const th = theme();
    poster.setAttribute('style', Object.entries(th.vars).map(([k, v]) => `${k}:${v}`).join(';'));
    const h = doc.header;
    const bg = headerBg();
    let out = '';

    if (bg) out += `<div class="p-topimg"><img src="${resolveSrc(bg)}" alt=""></div>`;
    else (th.decos || []).forEach((d) => {
      out += `<div class="p-deco" style="left:${d.x}px;top:${d.y}px;width:${d.s}px;height:${d.s}px;background:${d.c}"></div>`;
    });
    if (th.bottomImg) out += `<div class="p-bottomimg"><img src="${resolveSrc(th.bottomImg)}" alt=""></div>`;

    out += `<header class="p-header" data-edit="h.bg" style="${bg ? `min-height:${h.height}px` : ''}">`;
    if (h.logo) out += `<img class="p-logo" data-edit="h.logo" src="${resolveSrc(h.logo)}" alt="">`;
    if (h.title) out += `<h1 class="p-title" data-edit="h.title">${nl2br(h.title)}</h1>`;
    if (h.subtitle) out += `<p class="p-subtitle" data-edit="h.subtitle">${nl2br(h.subtitle)}</p>`;
    out += `</header><div class="p-body">`;

    doc.blocks.forEach((b) => {
      const bar = b.title ? `<div class="p-bar">${esc(b.title)}</div>` : '';
      if (b.type === 'text') {
        out += `<section class="p-sec t-text" data-edit="b:${b.id}">${bar}<div class="p-text ${b.align === 'center' ? 'center' : ''}">${nl2br(b.body)}</div></section>`;
      } else if (b.type === 'list') {
        const items = String(b.items || '').split('\n').map((s) => s.trim()).filter(Boolean);
        const st = b.style === 'num' || b.style === 'dot' ? b.style : '';
        out += `<section class="p-sec" data-edit="b:${b.id}">${bar}<ul class="p-list ${st}">${
          items.map((it, i) => `<li>${st === 'num' ? `<span class="n">${i + 1}</span>` : ''}${esc(it)}</li>`).join('')
        }</ul></section>`;
      } else if (b.type === 'image') {
        const img = b.src ? `<img class="p-img" src="${resolveSrc(b.src)}" alt="">` : '<div class="p-img-empty">点击左侧上传图片</div>';
        const cap = b.caption ? `<div class="p-caption">${nl2br(b.caption)}</div>` : '';
        out += `<section class="p-sec${b.bare ? ' bare' : ''}" data-edit="b:${b.id}">${bar}${img}${cap}</section>`;
      }
    });
    if (!doc.blocks.length) out += '<div class="p-empty-note">在左侧「内容」里添加段落、列表或图片</div>';

    const f = doc.footer;
    if (f.show) {
      out += `<section class="p-sec p-footer" data-edit="f">`;
      if (f.title) out += `<div class="p-bar">${esc(f.title)}</div>`;
      if (f.text) out += `<div class="p-text center">${nl2br(f.text)}</div>`;
      if (f.qr) out += `<img class="p-qr" src="${resolveSrc(f.qr)}" alt="">`;
      out += `</section>`;
    }
    out += `</div>`;
    poster.innerHTML = out;
    applySel();
    if (zoomMode === 'page') fitZoom(); else updateMeta();
  }
  let posterRaf = 0;
  const renderPosterSoon = () => { cancelAnimationFrame(posterRaf); posterRaf = requestAnimationFrame(renderPoster); };

  // 预览缩放：适应宽度
  const zoomBox = $('#posterZoom');
  const scrollBox = $('#previewScroll');
  let zoom = 0.4;
  let zoomMode = 'fit';
  try { zoomMode = localStorage.getItem('h5simple.zoom') || 'fit'; } catch {}
  function fitZoom() {
    const w = scrollBox.clientWidth - 48;
    if (w <= 0) return;
    zoom = Math.max(0.1, Math.min(0.6, w / POSTER_W));
    if (zoomMode === 'page' && poster.offsetHeight) zoom = Math.max(0.05, Math.min(zoom, (scrollBox.clientHeight - 30) / poster.offsetHeight));
    $$('#zoomSeg button').forEach((b) => b.classList.toggle('on', b.dataset.z === zoomMode));
    zoomBox.style.setProperty('--pz', zoom);
    updateMeta();
  }
  function updateMeta() {
    const hpx = poster.offsetHeight;
    $('#previewMeta').textContent = hpx ? `导出尺寸 ${POSTER_W * EXPORT_SCALE} × ${hpx * EXPORT_SCALE} px · 预览 ${Math.round(zoom * 100)}%` : '';
  }
  new ResizeObserver(fitZoom).observe(scrollBox);
  $('#zoomSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-z]');
    if (!b) return;
    zoomMode = b.dataset.z;
    try { localStorage.setItem('h5simple.zoom', zoomMode); } catch {}
    fitZoom();
  });

  // ---------- 左侧表单 ----------
  const autosize = (ta) => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };

  function field(label, bind, value, opts = {}) {
    const ph = opts.ph ? ` placeholder="${esc(opts.ph)}"` : '';
    const hint = opts.hint ? `<small class="hint">${esc(opts.hint)}</small>` : '';
    const ctl = opts.multi
      ? `<textarea data-bind="${bind}" rows="${opts.rows || 2}"${ph}>${esc(value)}</textarea>`
      : `<input type="text" data-bind="${bind}" value="${esc(value)}"${ph}>`;
    return `<label class="field"><span>${label}</span>${ctl}${hint}</label>`;
  }
  function seg(bind, value, options) {
    return `<div class="seg" data-seg="${bind}">${options.map(([v, t]) => `<button type="button" data-val="${v}" class="${v === value ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  }
  function imgSlot(label, bind, src, o = {}) {
    const url = resolveSrc(src);
    const acts = [];
    acts.push(`<button type="button" class="btn soft small" data-img-act="pick">${src ? '换图' : '上传图片'}</button>`);
    if (o.ai) acts.push(`<button type="button" class="btn soft small" data-img-act="ai">✨ AI 配图</button>`);
    if (o.resettable) acts.push(`<button type="button" class="btn ghost small" data-img-act="default">恢复默认</button>`);
    if (src) acts.push(`<button type="button" class="btn ghost small danger-text" data-img-act="remove">移除</button>`);
    return `<div class="field"><span>${label}</span>
      <div class="img-slot ${o.big ? 'big' : ''}" data-img="${bind}">
        <div class="img-thumb" data-img-act="pick" style="${url ? `background-image:url('${url}')` : ''}">${url ? '' : '＋'}</div>
        <div class="img-actions">${acts.join('')}</div>
      </div>${o.hint ? `<small class="hint">${esc(o.hint)}</small>` : ''}</div>`;
  }

  function renderThemes() {
    $('#themePicker').innerHTML = Object.entries(THEMES).map(([k, t]) => `
      <button type="button" class="theme-btn ${k === doc.theme ? 'on' : ''}" data-theme="${k}">
        <div class="swatch" style="background:${t.swatch}"><i style="background:${t.chip}"></i></div>${t.name}
      </button>`).join('');
  }

  function renderHeaderFields() {
    const h = doc.header;
    const bg = headerBg();
    $('#headerFields').innerHTML =
      field('主标题', 'header.title', h.title, { multi: true, rows: 2, hint: '回车换行' }) +
      field('副标题', 'header.subtitle', h.subtitle, { multi: true, rows: 2 }) +
      imgSlot('头图 / 背景', 'header.bg', bg, { ai: true, resettable: doc.header.bg !== null && !!theme().topImg, hint: '建议竖版图片，宽度会铺满整张长图' }) +
      (bg ? `<label class="field"><span>头图区域高度</span><input type="range" min="700" max="2200" step="10" data-bind="header.height" value="${h.height}"></label>` : '') +
      imgSlot('Logo', 'header.logo', h.logo, { hint: '透明底 PNG 效果最好' });
  }

  function renderFooterFields() {
    const f = doc.footer;
    let html = `<label class="toggle"><input type="checkbox" data-bind="footer.show" ${f.show ? 'checked' : ''}> 显示底部区域</label>`;
    if (f.show) {
      html += field('标题', 'footer.title', f.title, { ph: '例如：扫码投递' }) +
        imgSlot('二维码', 'footer.qr', f.qr) +
        field('文字', 'footer.text', f.text, { multi: true, rows: 4 });
    }
    $('#footerFields').innerHTML = html;
  }

  function blockBody(b) {
    const p = `b:${b.id}:`;
    if (b.type === 'text') {
      return field('标题', p + 'title', b.title, { ph: '留空则不显示标题' }) +
        field('正文', p + 'body', b.body, { multi: true, rows: 4 }) +
        `<div class="field"><span>对齐</span>${seg(p + 'align', b.align || 'left', [['left', '左对齐'], ['center', '居中']])}</div>`;
    }
    if (b.type === 'list') {
      return field('标题', p + 'title', b.title, { ph: '留空则不显示标题' }) +
        field('列表内容', p + 'items', b.items, { multi: true, rows: 5, hint: '一行一条' }) +
        `<div class="field"><span>样式</span>${seg(p + 'style', b.style || 'center', [['center', '居中'], ['dot', '圆点'], ['num', '序号']])}</div>`;
    }
    return field('标题', p + 'title', b.title, { ph: '可留空' }) +
      imgSlot('图片', p + 'src', b.src, { ai: true, big: true }) +
      field('图片说明', p + 'caption', b.caption, { ph: '可留空' }) +
      `<label class="toggle"><input type="checkbox" data-bind="${p}bare" ${b.bare ? 'checked' : ''}> 去掉白色卡片底，图片直接铺开</label>`;
  }

  function blockLabel(b) {
    if (b.title) return b.title;
    if (b.type === 'image') return b.caption || '（未命名图片）';
    if (b.type === 'list') return (b.items || '').split('\n')[0] || '（空列表）';
    return (b.body || '').slice(0, 18) || '（空段落）';
  }

  function renderBlocks() {
    $('#blockList').innerHTML = doc.blocks.map((b, i) => `
      <div class="block ${collapsed.has(b.id) ? 'collapsed' : ''}" data-id="${b.id}">
        <div class="block-head" data-toggle>
          <span class="handle" title="拖动调整顺序">⋮⋮</span>
          <span class="chev">▾</span>
          <span class="block-type">${BLOCK_TYPES[b.type]}</span>
          <span class="block-title">${esc(blockLabel(b))}</span>
          <span class="block-tools">
            <button type="button" data-bact="up" title="上移" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" data-bact="down" title="下移" ${i === doc.blocks.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" data-bact="dup" title="复制一份">⧉</button>
            <button type="button" data-bact="del" class="del" title="删除">✕</button>
          </span>
        </div>
        <div class="block-body">${blockBody(b)}</div>
      </div>`).join('') || '<p class="panel-tip">还没有内容，点下面的按钮添加。</p>';
    $$('#blockList textarea').forEach(autosize);
  }

  function renderEditor() {
    renderThemes();
    renderHeaderFields();
    renderBlocks();
    renderFooterFields();
    $$('#editor textarea').forEach(autosize);
  }

  // 绑定路径读写
  function setBind(bind, value) {
    if (bind.startsWith('b:')) {
      const [, id, key] = bind.split(':');
      const b = findBlock(id);
      if (b) b[key] = value;
      return;
    }
    const [sect, key] = bind.split('.');
    doc[sect][key] = value;
  }
  function getBind(bind) {
    if (bind.startsWith('b:')) {
      const [, id, key] = bind.split(':');
      return findBlock(id)?.[key];
    }
    const [sect, key] = bind.split('.');
    return doc[sect][key];
  }
  function rerenderFor(bind) {
    if (bind.startsWith('b:')) renderBlocks();
    else if (bind.startsWith('header')) renderHeaderFields();
    else renderFooterFields();
  }

  const editor = $('#editor');
  editor.addEventListener('input', (e) => {
    const el = e.target.closest('[data-bind]');
    if (!el) return;
    const bind = el.dataset.bind;
    if (el.type === 'checkbox') return; // 交给 change
    setBind(bind, el.type === 'range' ? +el.value : el.value);
    if (el.tagName === 'TEXTAREA') autosize(el);
    if (bind.startsWith('b:')) {
      const blk = el.closest('.block');
      const b = findBlock(blk.dataset.id);
      blk.querySelector('.block-title').textContent = blockLabel(b);
    }
    renderPosterSoon();
    touched();
  });
  editor.addEventListener('change', (e) => {
    const el = e.target.closest('[data-bind]');
    if (!el || el.type !== 'checkbox') return;
    setBind(el.dataset.bind, el.checked);
    rerenderFor(el.dataset.bind);
    renderPoster();
    commit();
  });

  editor.addEventListener('click', (e) => {
    // 风格
    const tb = e.target.closest('[data-theme]');
    if (tb) {
      doc.theme = tb.dataset.theme;
      renderThemes(); renderHeaderFields(); renderPoster(); commit();
      return;
    }
    // 分段选择
    const sb = e.target.closest('[data-seg] button');
    if (sb) {
      const box = sb.parentElement;
      setBind(box.dataset.seg, sb.dataset.val);
      $$('button', box).forEach((x) => x.classList.toggle('on', x === sb));
      renderPoster(); commit();
      return;
    }
    // 图片位
    const ia = e.target.closest('[data-img-act]');
    if (ia) {
      const bind = ia.closest('[data-img]').dataset.img;
      const act = ia.dataset.imgAct;
      if (act === 'pick') pickImage(bind);
      else if (act === 'ai') openAI(bind);
      else if (act === 'remove') { setBind(bind, ''); rerenderFor(bind); renderPoster(); commit(); }
      else if (act === 'default') { setBind(bind, null); rerenderFor(bind); renderPoster(); commit(); }
      return;
    }
    // 添加内容
    const add = e.target.closest('[data-add]');
    if (add) {
      const b = newBlock(add.dataset.add);
      doc.blocks.push(b);
      renderBlocks(); renderPoster(); commit();
      revealBlock(b.id, true);
      return;
    }
    // 内容块工具
    const bt = e.target.closest('[data-bact]');
    if (bt) {
      const id = bt.closest('.block').dataset.id;
      const i = doc.blocks.findIndex((b) => b.id === id);
      const act = bt.dataset.bact;
      if (act === 'up' && i > 0) [doc.blocks[i - 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i - 1]];
      else if (act === 'down' && i < doc.blocks.length - 1) [doc.blocks[i + 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i + 1]];
      else if (act === 'dup') doc.blocks.splice(i + 1, 0, { ...doc.blocks[i], id: uid() });
      else if (act === 'del') {
        const name = blockLabel(doc.blocks[i]);
        doc.blocks.splice(i, 1);
        toast(`已删除「${name}」`, '撤销', undo);
      }
      renderBlocks(); renderPoster(); commit();
      if (act !== 'del') flashBlock(act === 'dup' ? doc.blocks[i + 1].id : id);
      return;
    }
    // 折叠
    const head = e.target.closest('[data-toggle]');
    if (head && !e.target.closest('.handle')) {
      const blk = head.closest('.block');
      const id = blk.dataset.id;
      if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id);
      blk.classList.toggle('collapsed');
      $$('textarea', blk).forEach(autosize);
    }
  });

  // 聚焦左侧 → 高亮右侧
  editor.addEventListener('focusin', (e) => {
    const blk = e.target.closest('.block');
    if (blk) return select(`b:${blk.dataset.id}`, true);
    const bind = e.target.dataset?.bind || '';
    if (bind === 'header.title') select('h.title', true);
    else if (bind === 'header.subtitle') select('h.subtitle', true);
    else if (bind.startsWith('footer')) select('f', true);
  });

  // ---------- 拖动排序 ----------
  const list = $('#blockList');
  let dragId = null;
  list.addEventListener('mousedown', (e) => {
    const h = e.target.closest('.handle');
    if (h) h.closest('.block').draggable = true;
  });
  list.addEventListener('dragstart', (e) => {
    const blk = e.target.closest('.block');
    if (!blk) return;
    dragId = blk.dataset.id;
    blk.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
  });
  list.addEventListener('dragover', (e) => {
    if (!dragId) return;
    e.preventDefault();
    const blk = e.target.closest('.block');
    $$('.drop-before,.drop-after', list).forEach((x) => x.classList.remove('drop-before', 'drop-after'));
    if (!blk || blk.dataset.id === dragId) return;
    const r = blk.getBoundingClientRect();
    blk.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
  });
  list.addEventListener('drop', (e) => {
    if (!dragId) return;
    e.preventDefault();
    const blk = e.target.closest('.block');
    if (blk && blk.dataset.id !== dragId) {
      const after = blk.classList.contains('drop-after');
      const moving = doc.blocks.splice(doc.blocks.findIndex((b) => b.id === dragId), 1)[0];
      let j = doc.blocks.findIndex((b) => b.id === blk.dataset.id);
      doc.blocks.splice(after ? j + 1 : j, 0, moving);
      const id = dragId;
      dragId = null;
      renderBlocks(); renderPoster(); commit(); flashBlock(id);
    }
  });
  list.addEventListener('dragend', () => {
    dragId = null;
    $$('.block', list).forEach((b) => { b.draggable = false; b.classList.remove('dragging', 'drop-before', 'drop-after'); });
  });

  // ---------- 预览 ↔ 表单联动 ----------
  poster.addEventListener('click', (e) => {
    const t = e.target.closest('[data-edit]');
    if (!t) return;
    const key = t.dataset.edit;
    select(key, false);
    if (document.body.classList.contains('view-preview')) setView('edit');
    if (key.startsWith('b:')) return revealBlock(key.slice(2), true);
    const map = { 'h.title': 'header.title', 'h.subtitle': 'header.subtitle', 'h.logo': 'header.logo', 'h.bg': 'header.bg', f: 'footer.title' };
    const bind = map[key];
    const target = $(`#editor [data-bind="${bind}"]`) || $(`#editor [data-img="${bind}"]`) || $(key === 'f' ? '#footerPanel' : '#headerPanel');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (target.matches('input,textarea')) setTimeout(() => target.focus({ preventScroll: true }), 250);
    else pulse(target);
  });

  function pulse(el) {
    el.animate([{ boxShadow: '0 0 0 0 rgba(59,108,246,.5)' }, { boxShadow: '0 0 0 6px rgba(59,108,246,0)' }], { duration: 900, iterations: 2 });
  }
  function flashBlock(id) {
    const blk = $(`.block[data-id="${id}"]`);
    if (!blk) return;
    blk.classList.add('flash');
    setTimeout(() => blk.classList.remove('flash'), 1200);
  }
  function revealBlock(id, focus) {
    collapsed.delete(id);
    const blk = $(`.block[data-id="${id}"]`);
    if (!blk) return;
    blk.classList.remove('collapsed');
    $$('textarea', blk).forEach(autosize);
    blk.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashBlock(id);
    if (focus) {
      const f = blk.querySelector('input[type=text], textarea');
      if (f) setTimeout(() => f.focus({ preventScroll: true }), 250);
    }
    select(`b:${id}`, true);
  }
  function select(key, scrollPreview) {
    selKey = key;
    applySel();
    if (!scrollPreview) return;
    const el = poster.querySelector(`[data-edit="${key}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const box = scrollBox.getBoundingClientRect();
    if (r.top < box.top || r.top > box.bottom - 80) {
      scrollBox.scrollBy({ top: r.top - box.top - 60, behavior: 'smooth' });
    }
  }
  function applySel() {
    $$('.sel', poster).forEach((x) => x.classList.remove('sel'));
    if (selKey) poster.querySelector(`[data-edit="${selKey}"]`)?.classList.add('sel');
  }

  // ---------- 图片上传 ----------
  const picker = $('#filePicker');
  let pickBind = null;
  function pickImage(bind) {
    pickBind = bind;
    picker.value = '';
    picker.click();
  }
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (file && pickBind) await useFile(pickBind, file);
  });
  editor.addEventListener('dragover', (e) => {
    const slot = e.target.closest('[data-img]');
    if (!slot || dragId) return;
    e.preventDefault();
    slot.classList.add('drag');
  });
  editor.addEventListener('dragleave', (e) => e.target.closest('[data-img]')?.classList.remove('drag'));
  editor.addEventListener('drop', async (e) => {
    const slot = e.target.closest('[data-img]');
    if (!slot || dragId) return;
    e.preventDefault();
    slot.classList.remove('drag');
    const file = [...(e.dataTransfer.files || [])].find((f) => f.type.startsWith('image/'));
    if (file) await useFile(slot.dataset.img, file);
  });

  async function useFile(bind, file) {
    if (!file.type.startsWith('image/')) return toast('请选择图片文件');
    try {
      const url = await shrinkImage(file);
      const id = uid();
      assets[id] = url;
      setBind(bind, 'asset:' + id);
      rerenderFor(bind); renderPoster(); commit();
      toast('图片已更新');
    } catch (e) {
      console.error(e);
      toast('这张图片读取失败，换一张试试');
    }
  }
  function readAsDataURL(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }
  async function shrinkImage(file, maxW = POSTER_W * EXPORT_SCALE) {
    const url = await readAsDataURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.naturalWidth <= maxW && file.size < 1.5e6) return url;
    const w = Math.min(maxW, img.naturalWidth);
    const h = Math.round(img.naturalHeight * (w / img.naturalWidth));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const keepAlpha = /png|webp|gif/.test(file.type);
    return c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.9);
  }

  // ---------- AI 配图（ComfyUI 接口预留） ----------
  const ComfyUI = {
    get url() {
      try { return (JSON.parse(localStorage.getItem('h5simple.comfy') || '{}').url) || 'http://127.0.0.1:8188'; } catch { return 'http://127.0.0.1:8188'; }
    },
    set url(v) { try { localStorage.setItem('h5simple.comfy', JSON.stringify({ url: v })); } catch {} },
    async ping() {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4000);
      try {
        const r = await fetch(this.url.replace(/\/$/, '') + '/system_stats', { signal: ctrl.signal });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        return j?.devices?.[0]?.name || 'ComfyUI';
      } finally { clearTimeout(t); }
    },
    // TODO：接入真实工作流 —— POST /prompt 提交工作流 JSON，轮询 /history/{id}，再用 /view 取回图片
    async generate(/* prompt */) {
      throw new Error('NOT_IMPLEMENTED');
    },
  };

  const aiModal = $('#aiModal');
  let aiBind = null;
  function openAI(bind) {
    aiBind = bind;
    const isHeader = bind === 'header.bg';
    $('#aiPrompt').value = isHeader
      ? `${(doc.header.title || '').replace(/\n/g, ' ')}，竖版海报头图，${theme().name}风格，干净留白`
      : (getBind(bind.replace(/:src$/, ':title')) || '');
    $('#aiUrl').value = ComfyUI.url;
    $('#aiStatus').textContent = '';
    $('#aiStatus').className = 'ai-status';
    aiModal.hidden = false;
    setTimeout(() => $('#aiPrompt').focus(), 50);
  }
  const closeAI = () => { aiModal.hidden = true; };
  aiModal.addEventListener('click', (e) => { if (e.target === aiModal || e.target.closest('[data-close]')) closeAI(); });
  $('#aiUrl').addEventListener('change', (e) => { ComfyUI.url = e.target.value.trim(); });

  async function testConn() {
    const c = $('#aiConn');
    c.textContent = '连接中…'; c.className = 'conn';
    try {
      const name = await ComfyUI.ping();
      c.textContent = '已连接 · ' + name; c.className = 'conn ok';
      return true;
    } catch {
      c.textContent = '连接失败'; c.className = 'conn bad';
      return false;
    }
  }
  $('#aiTest').addEventListener('click', () => { ComfyUI.url = $('#aiUrl').value.trim(); testConn(); });
  $('#aiGo').addEventListener('click', async () => {
    const st = $('#aiStatus');
    if (!$('#aiPrompt').value.trim()) { st.className = 'ai-status warn'; st.textContent = '先写一句画面描述。'; return; }
    st.className = 'ai-status'; st.textContent = '正在连接 ComfyUI…';
    const ok = await testConn();
    st.className = 'ai-status warn';
    if (!ok) {
      $('#aiSettings').open = true;
      st.textContent = '没有连上 ComfyUI。请确认本机已启动 ComfyUI（加 --enable-cors-header 参数），并检查上面的服务地址。也可以先点「上传图片」用现成素材。';
      return;
    }
    try {
      const url = await ComfyUI.generate($('#aiPrompt').value.trim());
      const id = uid(); assets[id] = url;
      setBind(aiBind, 'asset:' + id); rerenderFor(aiBind); renderPoster(); commit(); closeAI();
    } catch {
      st.textContent = '已连上 ComfyUI。生成工作流还在接入中，这个演示版暂时不能出图，先用「上传图片」吧。';
    }
  });

  // ---------- 导出 ----------
  const busy = (on, text) => { $('#busy').hidden = !on; if (text) $('#busyText').textContent = text; };
  async function exportImage() {
    if (!window.html2canvas) return toast('导出组件加载失败，请检查网络后刷新');
    const fmt = $('#exportFormat').value;
    busy(true, '正在生成长图…');
    const keepSel = selKey;
    selKey = null; applySel();
    document.body.classList.add('exporting');
    const keepScroll = scrollBox.scrollTop;
    zoomBox.style.setProperty('--pz', 1);
    scrollBox.scrollTop = 0;
    try {
      await Promise.all($$('img', poster).map((i) => (i.complete ? null : i.decode().catch(() => null))));
      if (document.fonts?.ready) await document.fonts.ready;
      const opts = { useCORS: true, backgroundColor: null, logging: false };
      let canvas = await html2canvas(poster, { ...opts, scale: EXPORT_SCALE });
      let blob = await new Promise((r) => canvas.toBlob(r, `image/${fmt}`, 0.92));
      if (!blob) { // 超出浏览器画布上限时降一档
        canvas = await html2canvas(poster, { ...opts, scale: 1.5 });
        blob = await new Promise((r) => canvas.toBlob(r, `image/${fmt}`, 0.92));
      }
      if (!blob) throw new Error('canvas too large');
      const name = (doc.header.title || '长图').split('\n')[0].replace(/[\\/:*?"<>|]/g, '').slice(0, 20) || '长图';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.${fmt === 'jpeg' ? 'jpg' : 'png'}`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(`已导出 ${canvas.width} × ${canvas.height} px`);
    } catch (e) {
      console.error(e);
      toast('导出失败，内容太长时可以试试 JPG 或减少图片');
    } finally {
      document.body.classList.remove('exporting');
      fitZoom();
      scrollBox.scrollTop = keepScroll;
      selKey = keepSel; applySel();
      busy(false);
    }
  }
  $('#exportBtn').addEventListener('click', exportImage);

  // ---------- 顶栏 ----------
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  const menu = $('#moreMenu');
  $('#moreBtn').addEventListener('click', (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-wrap')) menu.hidden = true; });
  menu.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    menu.hidden = true;
    snapshot();
    doc = act === 'reset' ? sampleDoc() : blankDoc(doc.theme);
    collapsed.clear(); selKey = null;
    renderEditor(); renderPoster(); commit();
    toast(act === 'reset' ? '已恢复示例内容' : '已清空', '撤销', undo);
  });

  function setView(v) {
    document.body.classList.toggle('view-preview', v === 'preview');
    $$('.mobile-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    if (v === 'preview') requestAnimationFrame(fitZoom);
  }
  $$('.mobile-tabs button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeAI(); menu.hidden = true; return; }
    const typing = e.target.closest('input, textarea, [contenteditable]');
    const mod = e.metaKey || e.ctrlKey;
    if (!mod || typing) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
  });

  // ---------- 提示条 ----------
  let toastTimer;
  function toast(msg, actLabel, act) {
    const t = $('#toast');
    t.innerHTML = `<span>${esc(msg)}</span>${actLabel ? `<button type="button">${esc(actLabel)}</button>` : ''}`;
    t.hidden = false;
    if (actLabel) t.querySelector('button').onclick = () => { t.hidden = true; act(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, actLabel ? 5000 : 2200);
  }

  // ---------- 启动 ----------
  async function boot() {
    try {
      const saved = await DB.get('current');
      if (saved?.doc?.v === 2) {
        doc = saved.doc;
        Object.assign(assets, saved.assets || {});
      }
    } catch (e) { console.warn('读取存档失败', e); }
    hist.present = JSON.stringify(doc);
    renderEditor();
    renderPoster();
    fitZoom();
    updateHistBtns();
    poster.addEventListener('load', () => (zoomMode === 'page' ? fitZoom() : updateMeta()), true); // 图片加载后更新尺寸
  }
  boot();

  window.H5App = { get doc() { return doc; }, undo, redo, exportImage, ComfyUI };
})();

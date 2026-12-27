/* ============================================================
   赭山府 · 通用交互（抽屉 / 提示 / 大图 / 上传 / 格式化）
   ============================================================ */
(function (global) {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(n, cur) {
    var v = Number(n) || 0;
    return (cur || '¥') + v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  }
  function area(n) { return (Number(n) || 0).toLocaleString('zh-CN') + ' ㎡'; }

  function bytes(n) {
    if (!n) return '0 B';
    var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return n.toFixed(i ? 1 : 0) + ' ' + u[i];
  }

  function toast(msg, kind) {
    var wrap = $('#toasts');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .3s,transform .3s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(function () { el.remove(); }, 320);
    }, 3200);
  }

  /* ---------------- 抽屉 ---------------- */
  var drawerState = { onSave: null, onDelete: null };

  function openDrawer(opts) {
    var drawer = $('#drawer'), scrim = $('#scrim');
    $('#drawerTitle').textContent = opts.title || '编辑';
    var body = $('#drawerBody');
    body.innerHTML = '';
    if (typeof opts.body === 'string') body.innerHTML = opts.body;
    else if (opts.body) body.appendChild(opts.body);

    var foot = $('#drawerFoot');
    foot.innerHTML = '';
    (opts.actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'btn ' + (a.kind || '');
      b.textContent = a.label;
      b.addEventListener('click', function () {
        if (a.onClick) a.onClick();
        else if (a.close !== false) closeDrawer();
      });
      foot.appendChild(b);
    });

    drawer.classList.add('is-on');
    scrim.classList.add('is-on');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    if (opts.onOpen) opts.onOpen(body);
  }

  function closeDrawer() {
    var drawer = $('#drawer'), scrim = $('#scrim');
    drawer.classList.remove('is-on');
    scrim.classList.remove('is-on');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    drawerState.onSave = null;
  }

  /* ---------------- 确认框 ---------------- */
  function confirmBox(opts) {
    return new Promise(function (resolve) {
      var body = document.createElement('div');
      body.innerHTML = '<p style="font-size:14px;line-height:1.9;margin:0 0 6px">' + esc(opts.message) + '</p>' +
        (opts.detail ? '<p style="font-size:12px;color:var(--muted);margin:0">' + esc(opts.detail) + '</p>' : '');
      openDrawer({
        title: opts.title || '确认',
        body: body,
        actions: [
          { label: '取消', onClick: function () { closeDrawer(); resolve(false); } },
          {
            label: opts.confirmLabel || '确定', kind: opts.danger ? 'danger' : 'primary',
            onClick: function () { closeDrawer(); resolve(true); }
          }
        ]
      });
    });
  }

  /* ---------------- 大图 ---------------- */
  function lightbox(src, caption) {
    var lb = $('#lightbox');
    $('#lbImg').src = src;
    $('#lbCap').textContent = caption || '';
    lb.classList.add('is-on');
    lb.setAttribute('aria-hidden', 'false');
  }
  function closeLightbox() {
    var lb = $('#lightbox');
    lb.classList.remove('is-on');
    lb.setAttribute('aria-hidden', 'true');
  }

  /* ---------------- 文件选择 + 拖拽上传 ---------------- */
  function pickFiles(accept, multiple) {
    return new Promise(function (resolve) {
      var inp = document.createElement('input');
      inp.type = 'file';
      if (accept) inp.accept = accept;
      inp.multiple = !!multiple;
      inp.style.display = 'none';
      document.body.appendChild(inp);
      inp.addEventListener('change', function () {
        var files = Array.prototype.slice.call(inp.files || []);
        inp.remove();
        resolve(files);
      });
      inp.click();
    });
  }

  /* 绑定一个拖拽上传区：onFiles(Array<File>) */
  function bindDropzone(el, onFiles) {
    if (!el) return;
    ['dragenter', 'dragover'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); el.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); el.classList.remove('is-over'); });
    });
    el.addEventListener('drop', function (e) {
      var files = Array.prototype.slice.call(e.dataTransfer.files || []);
      if (files.length) onFiles(files);
    });
    el.addEventListener('click', function () {
      pickFiles('image/*', true).then(function (files) { if (files.length) onFiles(files); });
    });
  }

  /* ---------------- 图片缩略图列表渲染 ---------------- */
  function renderThumbs(container, ids, onRemove) {
    container.innerHTML = '';
    ids.forEach(function (id) {
      var wrap = document.createElement('div');
      wrap.className = 'thumb';
      var img = document.createElement('img');
      Store.mediaURL(id).then(function (u) { if (u) img.src = u; });
      var x = document.createElement('button');
      x.className = 'x'; x.textContent = '✕'; x.title = '移除';
      x.addEventListener('click', function (e) {
        e.stopPropagation();
        Store.delMedia(id);
        onRemove(id);
      });
      wrap.appendChild(img); wrap.appendChild(x);
      container.appendChild(wrap);
    });
  }

  /* ---------------- 自定义字段编辑器 ---------------- */
  function kvEditor(host, fields, onChange) {
    host.innerHTML = '';
    var rows = fields.slice();
    function draw() {
      host.innerHTML = '';
      rows.forEach(function (f, i) {
        var row = document.createElement('div');
        row.className = 'kvrow';
        var k = document.createElement('input');
        k.type = 'text'; k.placeholder = '字段名'; k.value = f.k || '';
        var v = document.createElement('input');
        v.type = 'text'; v.placeholder = '内容'; v.value = f.v || '';
        var d = document.createElement('button');
        d.className = 'icon-btn'; d.textContent = '✕'; d.title = '删除该字段';
        k.addEventListener('input', function () { rows[i].k = k.value; onChange && onChange(rows); });
        v.addEventListener('input', function () { rows[i].v = v.value; onChange && onChange(rows); });
        d.addEventListener('click', function () { rows.splice(i, 1); draw(); onChange && onChange(rows); });
        row.appendChild(k); row.appendChild(v); row.appendChild(d);
        host.appendChild(row);
      });
      var add = document.createElement('button');
      add.className = 'btn sm'; add.textContent = '+ 添加自定义字段';
      add.addEventListener('click', function () { rows.push({ k: '', v: '' }); draw(); onChange && onChange(rows); });
      host.appendChild(add);
    }
    draw();
    return { get: function () { return rows; } };
  }

  /* ---------------- CSV ---------------- */
  function toCSV(headers, rows) {
    function cell(v) {
      var s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    var lines = [headers.map(cell).join(',')];
    rows.forEach(function (r) { lines.push(r.map(cell).join(',')); });
    return '\uFEFF' + lines.join('\r\n');
  }

  function download(name, content, mime) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  global.UI = {
    $: $, $$: $$, esc: esc, money: money, area: area, bytes: bytes,
    toast: toast, openDrawer: openDrawer, closeDrawer: closeDrawer, confirmBox: confirmBox,
    lightbox: lightbox, closeLightbox: closeLightbox,
    pickFiles: pickFiles, bindDropzone: bindDropzone, renderThumbs: renderThumbs,
    kvEditor: kvEditor, toCSV: toCSV, download: download
  };
})(window);

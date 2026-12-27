/* ============================================================
   赭山府 · 模块一：户型设计
   大模块 → 若干小模块（户型）→ 每个小模块可放任意户型图 / 任意图片。
   ============================================================ */
(function (global) {
  'use strict';
  var $ = UI.$, esc = UI.esc;

  function cards() { return Store.state.floorplans; }

  function unitPrice(c) {
    return c.area > 0 ? Math.round(c.price / c.area) : 0;
  }

  function statbar() {
    var cs = cards();
    var ta = cs.reduce(function (a, c) { return a + (Number(c.area) || 0); }, 0);
    var tp = cs.reduce(function (a, c) { return a + (Number(c.price) || 0); }, 0);
    var avg = ta > 0 ? Math.round(tp / ta) : 0;
    return '<div class="statbar">' +
      '<div><b>' + cs.length + '</b><span>户型方案</span></div>' +
      '<div><b>' + ta.toLocaleString('zh-CN') + '</b><span>总面积 ㎡</span></div>' +
      '<div><b>' + UI.money(tp).replace('¥', '') + '</b><span>总价合计</span></div>' +
      '<div><b>' + avg.toLocaleString('zh-CN') + '</b><span>平均单价 元/㎡</span></div>' +
      '</div>';
  }

  function cardHTML(c) {
    var img = c.images && c.images.length
      ? '<img alt="" data-media="' + c.images[0] + '">'
      : '<span class="ph">府</span>';
    var multi = (c.images && c.images.length > 1)
      ? '<span class="multi-badge">' + c.images.length + ' 张图</span>' : '';
    return '' +
      '<article class="card" data-id="' + c.id + '">' +
      '  <div class="card-tools">' +
      '    <button class="icon-btn" data-act="copy" title="复制一份">⧉</button>' +
      '    <button class="icon-btn" data-act="del" title="删除">✕</button>' +
      '  </div>' +
      '  <div class="card-media" data-act="view">' + img + multi + '</div>' +
      '  <div class="card-body">' +
      '    <h3 class="card-name">' + esc(c.name) + '</h3>' +
      '    <p class="card-sub">' + esc(c.layout || '未填户型') + (c.orientation ? ' · ' + esc(c.orientation) + '向' : '') + '</p>' +
      '    <div class="kv-row"><span>建筑面积</span><b>' + UI.area(c.area) + '</b></div>' +
      '    <div class="kv-row"><span>总价</span><b>' + UI.money(c.price) + '</b></div>' +
      '    <div class="kv-row"><span>单价</span><b>' + unitPrice(c).toLocaleString('zh-CN') + ' 元/㎡</b></div>' +
      (c.floor ? '<div class="kv-row"><span>所在楼层</span><b>' + esc(c.floor) + '</b></div>' : '') +
      (c.tags && c.tags.length ? '<div style="margin-top:10px">' + c.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '    <div class="card-foot">' +
      '      <button class="btn sm" data-act="edit">编辑</button>' +
      '      <button class="btn sm" data-act="png">导出图纸</button>' +
      '    </div>' +
      '  </div>' +
      '</article>';
  }

  function render(root) {
    var cs = cards();
    var html = '<div class="panel-head">' +
      '<h2 class="panel-title">户型设计<small>FLOOR PLAN · 户型图纸与参数</small></h2>' +
      '<div class="panel-actions">' +
      '  <button class="btn" id="planImport">导入图纸</button>' +
      '  <button class="btn" id="planCSV">导出 CSV</button>' +
      '  <button class="btn primary" id="planAdd">+ 新增户型</button>' +
      '</div></div>' + statbar();

    if (!cs.length) {
      html += '<div class="empty"><span class="em-glyph">府</span><h4>还没有户型</h4>' +
        '<p>先建一个小模块（户型），再把户型图丢进来。<br>图片直接存本机，几十 G 也不怕。</p>' +
        '<button class="btn primary" id="planAdd2">+ 新增户型</button></div>';
    } else {
      html += '<div class="grid" id="planGrid">' + cs.map(cardHTML).join('') + '</div>';
    }
    root.innerHTML = html;

    bind(root);
  }

  function bind(root) {
    var add = root.querySelector('#planAdd') || root.querySelector('#planAdd2');
    if (add) add.addEventListener('click', function () { editCard(null); });
    var csv = root.querySelector('#planCSV');
    if (csv) csv.addEventListener('click', exportCSV);
    var imp = root.querySelector('#planImport');
    if (imp) imp.addEventListener('click', function () {
      UI.pickFiles('image/*', true).then(function (files) {
        if (!files.length) return;
        var c = { id: Store.uid('fp'), name: '导入户型 ' + new Date().toLocaleDateString('zh-CN'), layout: '', area: 0, price: 0, orientation: '', floor: '', tags: [], notes: '', images: [], fields: [], createdAt: Date.now() };
        var jobs = files.map(function (f) { return Store.addMedia(f).then(function (id) { c.images.push(id); }); });
        Promise.all(jobs).then(function () {
          cards().push(c);
          Store.save().then(function () { render(root); UI.toast('已导入 ' + files.length + ' 张图纸', 'ok'); });
        });
      });
    });

    root.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var id = card.getAttribute('data-id');
      var c = cards().filter(function (x) { return x.id === id; })[0];
      if (!c) return;
      var act = e.target.getAttribute('data-act');
      if (act === 'edit') { editCard(c, root); }
      else if (act === 'del') { removeCard(c, root); }
      else if (act === 'copy') { copyCard(c, root); }
      else if (act === 'png') { Exporter.planPNG(c); }
      else if (act === 'view') { viewPlan(c); }
    });
  }

  function viewPlan(c) {
    var body = document.createElement('div');
    if (c.images && c.images.length) {
      c.images.forEach(function (id, i) {
        var fig = document.createElement('figure');
        fig.style.margin = '0 0 16px';
        var img = document.createElement('img');
        img.style.width = '100%'; img.style.border = '1px solid var(--line)';
        img.addEventListener('click', function () { Store.mediaURL(id).then(function (u) { if (u) UI.lightbox(u, c.name); }); });
        Store.mediaURL(id).then(function (u) { if (u) img.src = u; });
        var cap = document.createElement('figcaption');
        cap.textContent = '图纸 ' + (i + 1) + ' · 点击放大';
        cap.style.cssText = 'font-size:11.5px;color:var(--muted);margin-top:6px;letter-spacing:.1em';
        fig.appendChild(img); fig.appendChild(cap);
        body.appendChild(fig);
      });
    } else {
      body.innerHTML = '<p style="color:var(--muted);font-size:13px">这个小模块还没有图纸，点“编辑”上传一张。</p>';
    }
    body.insertAdjacentHTML('beforeend',
      '<div class="kv-row"><span>户型</span><b>' + esc(c.layout || '-') + '</b></div>' +
      '<div class="kv-row"><span>建筑面积</span><b>' + UI.area(c.area) + '</b></div>' +
      '<div class="kv-row"><span>总价</span><b>' + UI.money(c.price) + '</b></div>' +
      '<div class="kv-row"><span>单价</span><b>' + unitPrice(c).toLocaleString('zh-CN') + ' 元/㎡</b></div>' +
      (c.notes ? '<p style="font-size:13px;line-height:1.9;color:var(--muted);margin-top:14px">' + esc(c.notes) + '</p>' : ''));
    UI.openDrawer({
      title: c.name,
      body: body,
      actions: [{ label: '关闭' }]
    });
  }

  function editCard(c, root) {
    root = root || document.getElementById('view-plan');
    var isNew = !c;
    c = c || { id: Store.uid('fp'), name: '', layout: '', area: 0, price: 0, orientation: '', floor: '', tags: [], notes: '', images: [], fields: [] };

    var body = document.createElement('div');
    body.innerHTML =
      '<div class="field"><label>户型名称</label><input type="text" id="fName" placeholder="如：云顶叠院 · A户型" value="' + esc(c.name) + '"></div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>户型结构</label><input type="text" id="fLayout" placeholder="如：三室两厅两卫" value="' + esc(c.layout) + '"></div>' +
      '  <div class="field"><label>建筑面积（㎡）</label><input type="number" id="fArea" min="0" step="0.01" value="' + (c.area || '') + '"></div>' +
      '</div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>总价（¥）</label><input type="number" id="fPrice" min="0" step="1" value="' + (c.price || '') + '"></div>' +
      '  <div class="field"><label>单价（元/㎡）· 自动算</label><input type="text" id="fUnit" readonly value="' + (c.area > 0 ? Math.round(c.price / c.area) : 0) + '"></div>' +
      '</div>' +
      '<div class="grid3">' +
      '  <div class="field"><label>朝向</label><select id="fOrient">' +
      ['南', '东南', '东', '东北', '北', '西北', '西', '西南'].map(function (o) {
        return '<option' + (c.orientation === o ? ' selected' : '') + '>' + o + '</option>';
      }).join('') + '</select></div>' +
      '  <div class="field"><label>所在楼层</label><input type="text" id="fFloor" placeholder="如：三层" value="' + esc(c.floor) + '"></div>' +
      '  <div class="field"><label>标签</label><input type="text" id="fTags" placeholder="用逗号分隔" value="' + esc((c.tags || []).join('，')) + '"></div>' +
      '</div>' +
      '<div class="field"><label>户型图 / 图片（可多张，任意大小）</label>' +
      '<div class="dropzone" id="dzPlan"><span class="dz-glyph">图</span>点击选择，或把图片拖进来<br><span class="hint">JPG / PNG / WEBP / GIF，文件直接存本机，不受上传大小限制</span></div>' +
      '<div class="thumbs" id="thPlan"></div></div>' +
      '<div class="field"><label>设计说明</label><textarea id="fNotes" placeholder="朝向、动线、采光、改造要点…">' + esc(c.notes) + '</textarea></div>' +
      '<div class="field"><label>自定义字段</label><div id="kvPlan"></div>' +
      '<p class="hint">想记什么就加什么：得房率、交付标准、装修预算…</p></div>';

    var ids = c.images.slice();
    var kv;

    UI.openDrawer({
      title: isNew ? '新增户型' : '编辑户型',
      body: body,
      onOpen: function (b) {
        var dz = b.querySelector('#dzPlan'), th = b.querySelector('#thPlan');
        function redrawThumbs() { UI.renderThumbs(th, ids, function (id) { ids = ids.filter(function (x) { return x !== id; }); }); }
        redrawThumbs();
        UI.bindDropzone(dz, function (files) {
          var p = files.map(function (f) {
            return Store.addMedia(f).then(function (id) { ids.push(id); });
          });
          Promise.all(p).then(function () { redrawThumbs(); UI.toast('图纸已存入本机（' + UI.bytes(files.reduce(function (a, f) { return a + f.size; }, 0)) + '）', 'ok'); });
        });

        kv = UI.kvEditor(b.querySelector('#kvPlan'), c.fields || []);

        var areaEl = b.querySelector('#fArea'), priceEl = b.querySelector('#fPrice'), unitEl = b.querySelector('#fUnit');
        function updUnit() {
          var a = Number(areaEl.value) || 0, p = Number(priceEl.value) || 0;
          unitEl.value = a > 0 ? Math.round(p / a) : 0;
        }
        areaEl.addEventListener('input', updUnit);
        priceEl.addEventListener('input', updUnit);
      },
      actions: [
        isNew ? null : {
          label: '删除', kind: 'danger', onClick: function () { UI.closeDrawer(); removeCard(c, root); }
        },
        {
          label: '保存', kind: 'primary', onClick: function () {
            var b = document.getElementById('drawerBody');
            c.name = b.querySelector('#fName').value.trim() || '未命名户型';
            c.layout = b.querySelector('#fLayout').value.trim();
            c.area = Number(b.querySelector('#fArea').value) || 0;
            c.price = Number(b.querySelector('#fPrice').value) || 0;
            c.orientation = b.querySelector('#fOrient').value;
            c.floor = b.querySelector('#fFloor').value.trim();
            c.tags = b.querySelector('#fTags').value.split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
            c.notes = b.querySelector('#fNotes').value.trim();
            c.images = ids;
            c.fields = (kv ? kv.get() : []).filter(function (f) { return f.k; });
            if (isNew) cards().push(c);
            Store.save().then(function () {
              UI.closeDrawer(); render(root); UI.toast('户型已保存', 'ok');
            });
          }
        }
      ].filter(Boolean)
    });
  }

  function removeCard(c, root) {
    UI.confirmBox({
      title: '删除户型', message: '确定删除「' + c.name + '」吗？',
      detail: '该户型下的图纸与字段会一起删除，无法恢复。', confirmLabel: '删除', danger: true
    }).then(function (ok) {
      if (!ok) return;
      (c.images || []).forEach(function (id) { Store.delMedia(id); });
      cards().splice(cards().indexOf(c), 1);
      Store.save().then(function () { render(root); UI.toast('已删除'); });
    });
  }

  function copyCard(c, root) {
    var n = JSON.parse(JSON.stringify(c));
    n.id = Store.uid('fp');
    n.name = c.name + ' · 副本';
    n.createdAt = Date.now();
    n.fields = (n.fields || []).map(function (f) { return { k: f.k, v: f.v }; });
    cards().splice(cards().indexOf(c) + 1, 0, n);
    Store.save().then(function () { render(root); UI.toast('已复制一份', 'ok'); });
  }

  function exportCSV() {
    var cs = cards();
    var headers = ['户型名称', '户型结构', '面积(㎡)', '总价(元)', '单价(元/㎡)', '朝向', '楼层', '标签', '图纸数', '设计说明'];
    var rows = cs.map(function (c) {
      return [c.name, c.layout, c.area, c.price, unitPrice(c), c.orientation, c.floor, (c.tags || []).join(' '), (c.images || []).length, c.notes];
    });
    UI.download('赭山府-户型汇总.csv', UI.toCSV(headers, rows), 'text/csv;charset=utf-8');
    UI.toast('户型 CSV 已导出', 'ok');
  }

  function fillMedia(root) {
    UI.$$('.card-media img[data-media]', root).forEach(function (img) {
      var id = img.getAttribute('data-media');
      Store.mediaURL(id).then(function (u) { if (u) img.src = u; });
    });
  }

  global.Plan = {
    render: function (root) { render(root); fillMedia(root); },
    unitPrice: unitPrice,
    exportCSV: exportCSV
  };
})(window);

/* ============================================================
   赭山府 · 主程序
   ============================================================ */
(function (global) {
  'use strict';
  var $ = UI.$;

  var views = {
    plan: { el: '#view-plan', render: function (root) { Plan.render(root); } },
    furniture: { el: '#view-furniture', render: function (root) { Furniture.render(root); } },
    parking: { el: '#view-parking', render: function (root) { Parking.render(root); } },
    pricing: { el: '#view-pricing', render: function (root) { Pricing.render(root); } }
  };
  var current = 'plan';

  function switchView(name) {
    if (!views[name]) name = 'plan';
    current = name;
    Object.keys(views).forEach(function (k) {
      $(views[k].el).classList.toggle('is-active', k === name);
    });
    UI.$$('.peak').forEach(function (b) {
      var on = b.getAttribute('data-view') === name;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    UI.$$('.tab[data-view]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-view') === name);
    });
    views[name].render($(views[name].el));
    Dashboard.refreshHero();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCurrent() { switchView(current); }

  /* ---------- 项目信息 ---------- */
  function openProject() {
    var m = Store.state.meta;
    var body = document.createElement('div');
    body.innerHTML =
      '<div class="field"><label>项目名称</label><input type="text" id="mProject" value="' + esc(m.project) + '"></div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>客户</label><input type="text" id="mClient" value="' + esc(m.client) + '"></div>' +
      '  <div class="field"><label>设计单位</label><input type="text" id="mDesigner" value="' + esc(m.designer) + '"></div>' +
      '</div>' +
      '<div class="field"><label>货币符号</label><input type="text" id="mCur" value="' + esc(m.currency || '¥') + '"></div>' +
      '<p class="hint">这些名字会出现在导出的方案书和打包文件里。</p>';
    UI.openDrawer({
      title: '项目信息',
      body: body,
      actions: [
        { label: '取消' },
        {
          label: '保存', kind: 'primary', onClick: function () {
            m.project = body.querySelector('#mProject').value.trim();
            m.client = body.querySelector('#mClient').value.trim();
            m.designer = body.querySelector('#mDesigner').value.trim();
            m.currency = body.querySelector('#mCur').value.trim() || '¥';
            Store.save().then(function () { UI.closeDrawer(); Dashboard.refreshHero(); UI.toast('已保存', 'ok'); });
          }
        }
      ]
    });
  }

  /* ---------- 导出菜单 ---------- */
  function openExportMenu() {
    var body = document.createElement('div');
    var lead = document.createElement('p');
    lead.style.cssText = 'font-size:13px;color:var(--muted);line-height:1.9;margin:0 0 18px';
    lead.textContent = '所有导出都在本机完成，不经过网络。';
    body.appendChild(lead);

    var list = document.createElement('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:10px';

    var rows = [
      ['方案书 PDF', '三个模块汇总成一份可打印的方案书（浏览器打印 → 存为 PDF）', function () { UI.closeDrawer(); Exporter.printSheet(); }],
      ['完整项目包 ZIP', '项目数据 + 三份 CSV + 全部原图，一个包带走', function () { UI.closeDrawer(); Exporter.exportProjectZip(); }],
      ['户型汇总 CSV', '户型参数清单，可直接进 Excel', function () { UI.closeDrawer(); Plan.exportCSV(); }],
      ['家具清单 CSV', '含空间、品类、单价、数量、小计', function () { UI.closeDrawer(); Furniture.exportCSV(); }],
      ['车位清单 CSV', '车位编号、尺寸、价格与状态', function () { UI.closeDrawer(); Parking.exportCSV(); }],
      ['核价单 CSV', '三个模块所有标价项的合计与明细', function () { UI.closeDrawer(); Pricing.exportCSV(); }],
      ['家具图片包 ZIP', '把家具照片按空间/品类打包', function () { UI.closeDrawer(); Exporter.furnitureImagesZip(); }],
      ['导入项目 JSON', '从别人发来的项目包恢复数据', function () { UI.closeDrawer(); Exporter.importProject(); }]
    ];

    rows.forEach(function (r) {
      var b = document.createElement('button');
      b.className = 'btn';
      b.style.cssText = 'text-align:left;padding:14px 16px;display:block;width:100%';
      var t = document.createElement('span');
      t.style.cssText = 'display:block;font-size:13.5px;color:var(--bone);letter-spacing:.06em';
      t.textContent = r[0];
      var d = document.createElement('span');
      d.style.cssText = 'display:block;font-size:11.5px;color:var(--muted);margin-top:5px;font-weight:300';
      d.textContent = r[1];
      b.appendChild(t); b.appendChild(d);
      b.addEventListener('click', r[2]);
      list.appendChild(b);
    });

    body.appendChild(list);
    UI.openDrawer({ title: '导出中心', body: body, actions: [{ label: '关闭' }] });
  }

  /* ---------- 主题 ---------- */
  function toggleTheme() {
    var root = document.documentElement;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('zsf-theme', next); } catch (e) { }
    if (next === 'light') document.body.style.background = ''; else document.body.style.background = '';
    redrawCharts();
  }
  function redrawCharts() {
    var panel = document.getElementById('dashPanel');
    if (panel && !panel.hidden) Dashboard.render(panel);
    var root = $(views[current].el);
    if (current === 'parking') {
      var cvs = UI.$$('canvas[data-plan]', root);
      Store.state.parking.forEach(function (z) {
        var cv = cvs.filter(function (c) { return c.getAttribute('data-plan') === z.id; })[0];
        if (cv) Parking.drawPlan(cv, z);
      });
    }
  }

  /* ---------- 全局搜索：搜什么就直接显示多少钱 ---------- */
  function searchAll(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return [];
    var out = [];

    Store.state.floorplans.forEach(function (c) {
      var hay = [c.name, c.layout, c.orientation, c.floor, c.notes, (c.tags || []).join(' ')].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return;
      out.push({
        kind: '户型', title: c.name,
        sub: [c.layout, c.area ? c.area + ' ㎡' : '', c.orientation].filter(Boolean).join(' · '),
        price: Number(c.price) || 0,
        note: c.area > 0 ? Math.round(c.price / c.area) + ' 元/㎡' : '',
        act: function () { switchView('plan'); Plan.editCard(c); }
      });
    });

    Furniture.allItems().forEach(function (x) {
      var hay = [x.i.name, x.i.brand, x.i.spec, x.i.color, x.i.note, x.c.name, x.g.name].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return;
      out.push({
        kind: '家具', title: x.i.name,
        sub: x.g.name + ' / ' + x.c.name + (x.i.brand ? ' · ' + x.i.brand : ''),
        price: Furniture.itemTotal(x.i),
        note: x.i.price ? UI.money(x.i.price) + ' × ' + x.i.qty : '',
        act: function () { switchView('furniture'); Furniture.editItem(x.g, x.c, x.i); }
      });
    });

    Store.state.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        var hay = [sp.no, sp.type, sp.note, z.name].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return;
        var isRent = sp.status === 'rent';
        out.push({
          kind: '车位', title: sp.no,
          sub: z.name + ' · ' + (sp.type || '车位') + ' · ' + (sp.status === 'sold' ? '已售' : sp.status === 'rent' ? '已租' : '空闲'),
          price: Number(isRent ? sp.rent : sp.price) || 0,
          note: isRent ? '月租' : (sp.status === 'free' ? '待售' : ''),
          act: function () { switchView('parking'); Parking.editSpot(z, sp); }
        });
      });
    });

    out.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
    return out;
  }

  function renderSearch(q) {
    var box = $('#searchResults');
    if (!box) return;
    var res = searchAll(q);
    if (!q || !q.trim()) { box.hidden = true; box.innerHTML = ''; return; }
    if (!res.length) {
      box.innerHTML = '<div class="sr-empty">没有找到「' + UI.esc(q) + '」<br><span style="font-size:11px">换个词试试，或在对应模块里新增一条</span></div>';
      box.hidden = false;
      return;
    }
    var html = '<div class="sr-head">' + res.length + ' 条结果 · 按金额从高到低</div>';
    res.slice(0, 40).forEach(function (r, i) {
      html += '<div class="sr-item" data-i="' + i + '">' +
        '<div><div class="sr-title"><span class="sr-kind">' + UI.esc(r.kind) + '</span>' + UI.esc(r.title) + '</div>' +
        '<div class="sr-sub">' + UI.esc(r.sub) + '</div></div>' +
        '<div class="sr-price">' + UI.money(r.price) +
        (r.note ? '<small>' + UI.esc(r.note) + '</small>' : '') + '</div>' +
        '</div>';
    });
    box.innerHTML = html;
    box.hidden = false;
    UI.$$('.sr-item', box).forEach(function (el) {
      el.addEventListener('click', function () {
        var r = res[Number(el.getAttribute('data-i'))];
        box.hidden = true;
        if (r && r.act) r.act();
      });
    });
  }

  function openSearch() {
    var box = $('#searchResults');
    if (!box) return;
    box.hidden = true;
    box.innerHTML = '';
    $('#globalSearch').value = '';
    $('#globalSearch').focus();
  }

  /* ---------- 主程序 ---------- */
  function boot() {
    try {
      var t = localStorage.getItem('zsf-theme');
      if (t) document.documentElement.setAttribute('data-theme', t);
    } catch (e) { }

    Store.load().then(function () {
      switchView('plan');

      UI.$$('.peak').forEach(function (b) {
        b.addEventListener('click', function () { switchView(b.getAttribute('data-view')); });
      });
      UI.$$('.tab[data-view]').forEach(function (b) {
        b.addEventListener('click', function () { switchView(b.getAttribute('data-view')); });
      });

      $('#themeToggle').addEventListener('click', toggleTheme);
      $('#exportAllBtn').addEventListener('click', openExportMenu);
      $('#openProject').addEventListener('click', openProject);

      // 搜索
      var searchInput = $('#globalSearch');
      var searchTimer = null;
      searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () { renderSearch(searchInput.value); }, 140);
      });
      searchInput.addEventListener('focus', function () {
        if (searchInput.value.trim()) renderSearch(searchInput.value);
      });
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var first = $('#searchResults .sr-item');
          if (first) { e.preventDefault(); first.click(); }
          else { switchView('pricing'); }
        } else if (e.key === 'Escape') {
          $('#searchResults').hidden = true;
          searchInput.blur();
        }
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.search-wrap')) $('#searchResults').hidden = true;
      });

      var dashBtn = $('#toggleDash'), dashPanel = $('#dashPanel');
      dashBtn.addEventListener('click', function () {
        var show = dashPanel.hidden;
        dashPanel.hidden = !show;
        dashBtn.classList.toggle('is-active', show);
        if (show) Dashboard.render(dashPanel);
      });

      $('#drawerClose').addEventListener('click', UI.closeDrawer);
      $('#scrim').addEventListener('click', UI.closeDrawer);
      $('#lbClose').addEventListener('click', UI.closeLightbox);
      $('#lightbox').addEventListener('click', function (e) {
        if (e.target.id === 'lightbox') UI.closeLightbox();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          UI.closeDrawer(); UI.closeLightbox();
        }
      });

      var rt;
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(redrawCharts, 220);
      });

      // 首次进入打个招呼
      setTimeout(function () {
        UI.toast('赭山府已就绪 · 数据只存在这台电脑上');
      }, 700);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  global.App = { switchView: switchView, renderCurrent: renderCurrent, openExportMenu: openExportMenu };
})(window);

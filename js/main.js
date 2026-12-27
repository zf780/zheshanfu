/* ============================================================
   赭山府 · 主程序
   ============================================================ */
(function (global) {
  'use strict';
  var $ = UI.$;

  var views = {
    plan: { el: '#view-plan', render: function (root) { Plan.render(root); } },
    furniture: { el: '#view-furniture', render: function (root) { Furniture.render(root); } },
    parking: { el: '#view-parking', render: function (root) { Parking.render(root); } }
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

  /* ---------- 启动 ---------- */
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

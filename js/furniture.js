/* ============================================================
   赭山府 · 模块二：家具模块
   结构：空间分组（大模块里的分组）→ 品类（大模块）→ 物品
   沙发、椅子、电视、鱼缸、窗帘、牙膏牙刷……想到什么加什么。
   ============================================================ */
(function (global) {
  'use strict';
  var $ = UI.$, esc = UI.esc;

  function groups() { return Store.state.furniture; }

  function itemTotal(it) { return (Number(it.price) || 0) * (Number(it.qty) || 1); }
  function groupTotal(g) {
    return g.cats.reduce(function (a, c) {
      return a + c.items.reduce(function (b, it) { return b + itemTotal(it); }, 0);
    }, 0);
  }
  function groupCount(g) {
    return g.cats.reduce(function (a, c) { return a + c.items.length; }, 0);
  }
  function allItems() {
    var out = [];
    groups().forEach(function (g) { g.cats.forEach(function (c) { c.items.forEach(function (i) { out.push({ g: g, c: c, i: i }); }); }); });
    return out;
  }

  function statbar() {
    var gs = groups();
    var items = allItems();
    var total = gs.reduce(function (a, g) { return a + groupTotal(g); }, 0);
    var cats = gs.reduce(function (a, g) { return a + g.cats.length; }, 0);
    return '<div class="statbar">' +
      '<div><b>' + gs.length + '</b><span>空间分组</span></div>' +
      '<div><b>' + cats + '</b><span>家具品类</span></div>' +
      '<div><b>' + items.length + '</b><span>物品条目</span></div>' +
      '<div><b>' + UI.money(total).replace('¥', '') + '</b><span>家具预算</span></div>' +
      '</div>';
  }

  function itemHTML(g, c, it) {
    return '<div class="item" data-gid="' + g.id + '" data-cid="' + c.id + '" data-iid="' + it.id + '">' +
      '<div class="item-img" data-act="viewimg">' +
      (it.images && it.images.length ? '<img alt="" data-media="' + it.images[0] + '">' : '<span class="ph">物</span>') +
      '</div>' +
      '<div class="item-main">' +
      '  <p class="item-name">' + esc(it.name) + (it.qty > 1 ? '<span class="qty">×' + it.qty + '</span>' : '') + '</p>' +
      '  <p class="item-meta">' + [it.brand, it.spec, it.color].filter(Boolean).map(esc).join(' · ') + '</p>' +
      (it.note ? '<p class="item-meta">备注：' + esc(it.note) + '</p>' : '') +
      '  <div class="item-price">' + UI.money(itemTotal(it)) + (it.price ? ' <span style="font-size:11px;color:var(--muted)">（' + UI.money(it.price) + ' × ' + it.qty + '）</span>' : '') + '</div>' +
      '</div>' +
      '<div class="item-tools">' +
      '  <button class="icon-btn" data-act="edit" title="编辑">✎</button>' +
      '  <button class="icon-btn" data-act="del" title="删除">✕</button>' +
      '</div>' +
      '</div>';
  }

  function groupHTML(g, i) {
    var open = i === 0 ? ' is-open' : '';
    return '<section class="group' + open + '" data-gid="' + g.id + '">' +
      '<div class="group-head">' +
      '  <span class="chev">▶</span>' +
      '  <h4>' + esc(g.name) + '</h4>' +
      '  <span class="g-meta">' + g.cats.length + ' 品类 · ' + groupCount(g) + ' 件 · ' + UI.money(groupTotal(g)) + '</span>' +
      '  <div class="g-actions">' +
      '    <button class="btn sm" data-act="addcat">+ 品类</button>' +
      '    <button class="btn sm" data-act="additem">+ 物品</button>' +
      '    <button class="btn sm" data-act="tpl">模板</button>' +
      '    <button class="icon-btn" data-act="rename" title="重命名">✎</button>' +
      '    <button class="icon-btn" data-act="delgroup" title="删除分组">✕</button>' +
      '  </div>' +
      '</div>' +
      '<div class="group-body">' +
      (g.cats.length ? g.cats.map(function (c) {
        return '<div class="cat" data-cid="' + c.id + '">' +
          '<div class="cat-head"><h5>' + esc(c.name) + '</h5><span class="cat-line"></span>' +
          '<span style="font-size:11px;color:var(--muted)">' + c.items.length + ' 件 · ' +
          UI.money(c.items.reduce(function (a, i) { return a + itemTotal(i); }, 0)) + '</span>' +
          '<button class="icon-btn" data-act="renamecat" title="重命名品类">✎</button>' +
          '<button class="icon-btn" data-act="delcat" title="删除品类">✕</button></div>' +
          '<div class="item-grid">' + c.items.map(function (it) { return itemHTML(g, c, it); }).join('') + '</div>' +
          '</div>';
      }).join('') : '<p style="color:var(--muted);font-size:12.5px;margin:0">这个空间还是空的，点“+ 品类”建一个，再往里加东西。</p>') +
      '</div></section>';
  }

  function render(root) {
    var gs = groups();
    var html = '<div class="panel-head">' +
      '<h2 class="panel-title">家具模块<small>FURNITURE · 从沙发到牙刷都能挂</small></h2>' +
      '<div class="panel-actions">' +
      '  <button class="btn" id="fuCSV">导出 CSV</button>' +
      '  <button class="btn" id="fuZIP">导出图片包</button>' +
      '  <button class="btn primary" id="fuAdd">+ 新建空间</button>' +
      '</div></div>' + statbar();

    if (!gs.length) {
      html += '<div class="empty"><span class="em-glyph">物</span><h4>家具模块还是空的</h4>' +
        '<p>先建一个空间（客厅、卧室、卫浴……），<br>再在大模块里加品类，品类里加物品。</p>' +
        '<button class="btn primary" id="fuAdd2">+ 新建空间</button></div>';
    } else {
      html += '<div id="fuGroups">' + gs.map(groupHTML).join('') + '</div>';
    }
    root.innerHTML = html;
    bind(root);
    fillMedia(root);
  }

  function fillMedia(root) {
    UI.$$('img[data-media]', root).forEach(function (img) {
      Store.mediaURL(img.getAttribute('data-media')).then(function (u) { if (u) img.src = u; });
    });
  }

  function findGroup(id) { return groups().filter(function (g) { return g.id === id; })[0]; }
  function findCat(g, id) { return g.cats.filter(function (c) { return c.id === id; })[0]; }
  function findItem(g, c, id) { return c.items.filter(function (i) { return i.id === id; })[0]; }

  /* ---------------- 空间模板：一键套用 ---------------- */
  var TEMPLATES = {
    '客厅标准': [
      { cat: '沙发茶几', items: [
        { name: '三人位布艺沙发', brand: '', spec: '2200×900×800mm', price: 6800, qty: 1, color: '米灰' },
        { name: '电视柜', brand: '', spec: '1800×400×450mm', price: 2600, qty: 1, color: '原木' },
        { name: '长茶几', brand: '', spec: '1200×600×380mm', price: 1800, qty: 1, color: '胡桃色' }
      ] },
      { cat: '电视影音', items: [
        { name: '65 寸电视', brand: '', spec: '1440×830×70mm', price: 5999, qty: 1, color: '黑' },
        { name: '回音壁', brand: '', spec: '950×120×110mm', price: 1999, qty: 1, color: '黑' }
      ] },
      { cat: '灯饰窗帘', items: [
        { name: '主灯', brand: '', spec: '800×800mm', price: 1200, qty: 1, color: '哑黑' },
        { name: '遮光窗帘', brand: '', spec: '高 2700mm', price: 2600, qty: 2, color: '砂金' }
      ] }
    ],
    '主卧标准': [
      { cat: '床与床垫', items: [
        { name: '实木软包床', brand: '', spec: '2000×1800mm', price: 7800, qty: 1, color: '胡桃色' },
        { name: '乳胶床垫', brand: '', spec: '2000×1800×280mm', price: 4600, qty: 1, color: '白' }
      ] },
      { cat: '收纳', items: [
        { name: '衣柜', brand: '', spec: '2400×600×2400mm', price: 9800, qty: 1, color: '奶油白' }
      ] },
      { cat: '灯饰窗帘', items: [
        { name: '床头灯', brand: '', spec: '', price: 380, qty: 2, color: '黄铜' },
        { name: '遮光窗帘', brand: '', spec: '高 2700mm', price: 2600, qty: 1, color: '砂金' }
      ] }
    ],
    '儿童房标准': [
      { cat: '床与床垫', items: [
        { name: '儿童床 1.2m', brand: '', spec: '1200×2000mm', price: 2600, qty: 1, color: '原木' },
        { name: '儿童床垫', brand: '', spec: '1200×2000×100mm', price: 1200, qty: 1, color: '白' }
      ] },
      { cat: '学习桌', items: [
        { name: '升降学习桌', brand: '', spec: '1200×600mm', price: 3200, qty: 1, color: '白' },
        { name: '人体工学椅', brand: '', spec: '', price: 1900, qty: 1, color: '灰' }
      ] }
    ],
    '厨房标准': [
      { cat: '橱柜与灶具', items: [
        { name: '整体橱柜', brand: '', spec: '3600×600×850mm', price: 26000, qty: 1, color: '哑光白' },
        { name: '油烟机', brand: '', spec: '', price: 4200, qty: 1, color: '不锈钢' },
        { name: '燃气灶', brand: '', spec: '', price: 2800, qty: 1, color: '黑' }
      ] },
      { cat: '小家电', items: [
        { name: '洗碗机', brand: '', spec: '600×550×850mm', price: 5600, qty: 1, color: '银' },
        { name: '冰箱', brand: '', spec: '700×700×1900mm', price: 6800, qty: 1, color: '银' }
      ] }
    ],
    '卫浴标准': [
      { cat: '洁具', items: [
        { name: '智能马桶', brand: '', spec: '', price: 3800, qty: 1, color: '白' },
        { name: '淋浴花洒套装', brand: '', spec: '', price: 1800, qty: 1, color: '哑黑' },
        { name: '浴室柜', brand: '', spec: '900×480×550mm', price: 2200, qty: 1, color: '岩板灰' }
      ] },
      { cat: '日用细物', items: [
        { name: '电动牙刷', brand: '', spec: '', price: 399, qty: 2, color: '白' },
        { name: '牙膏', brand: '', spec: '120g', price: 19.9, qty: 6, color: '' },
        { name: '毛巾浴巾', brand: '', spec: '', price: 120, qty: 4, color: '米白' }
      ] }
    ],
    '书房标准': [
      { cat: '书桌与座椅', items: [
        { name: '实木书桌', brand: '', spec: '1600×700×750mm', price: 4200, qty: 1, color: '胡桃色' },
        { name: '人体工学椅', brand: '', spec: '', price: 3200, qty: 1, color: '黑' }
      ] },
      { cat: '收纳', items: [
        { name: '书柜', brand: '', spec: '900×350×2200mm', price: 3600, qty: 1, color: '原木' }
      ] }
    ]
  };

  function applyTemplate(g, key) {
    var tpl = TEMPLATES[key];
    if (!tpl) return;
    tpl.forEach(function (t) {
      var cat = g.cats.filter(function (c) { return c.name === t.cat; })[0];
      if (!cat) {
        cat = { id: Store.uid('cat'), name: t.cat, items: [] };
        g.cats.push(cat);
      }
      t.items.forEach(function (it) {
        cat.items.push({
          id: Store.uid('it'), name: it.name, brand: it.brand || '', spec: it.spec || '',
          color: it.color || '', price: it.price || 0, qty: it.qty || 1,
          note: '模板套用，可自行调整', images: [], fields: []
        });
      });
    });
  }

  function openTemplatePicker(g, root) {
    var body = document.createElement('div');
    body.innerHTML = '<p style="font-size:13px;color:var(--muted);line-height:1.9;margin:0 0 16px">' +
      '套用后会在「' + esc(g.name) + '」里追加对应的品类与物品，<br>同名品类会并入已有品类，可以再逐项调整价格与数量。</p>';
    var list = document.createElement('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    Object.keys(TEMPLATES).forEach(function (key) {
      var tpl = TEMPLATES[key];
      var count = tpl.reduce(function (a, t) { return a + t.items.length; }, 0);
      var b = document.createElement('button');
      b.className = 'btn';
      b.style.cssText = 'text-align:left;padding:14px 16px;display:block;width:100%';
      b.innerHTML = '<span style="display:block;font-size:13.5px;color:var(--bone)">' + esc(key) + '</span>' +
        '<span style="display:block;font-size:11.5px;color:var(--muted);margin-top:5px;font-weight:300">' +
        tpl.length + ' 个品类 · ' + count + ' 件物品</span>';
      b.addEventListener('click', function () {
        applyTemplate(g, key);
        Store.save().then(function () {
          UI.closeDrawer();
          render(root);
          UI.toast('已套用「' + key + '」模板', 'ok');
        });
      });
      list.appendChild(b);
    });
    body.appendChild(list);
    UI.openDrawer({ title: '套用空间模板', body: body, actions: [{ label: '关闭' }] });
  }

  function bind(root) {
    var add = root.querySelector('#fuAdd') || root.querySelector('#fuAdd2');
    if (add) add.addEventListener('click', function () { editGroup(null, root); });
    var csv = root.querySelector('#fuCSV');
    if (csv) csv.addEventListener('click', exportCSV);
    var zip = root.querySelector('#fuZIP');
    if (zip) zip.addEventListener('click', function () { Exporter.furnitureImagesZip(); });

    root.addEventListener('click', function (e) {
      var head = e.target.closest('.group-head');
      var item = e.target.closest('.item');
      if (item) {
        var g = findGroup(item.getAttribute('data-gid'));
        var c = findCat(g, item.getAttribute('data-cid'));
        var it = findItem(g, c, item.getAttribute('data-iid'));
        var act = e.target.getAttribute('data-act');
        if (act === 'edit') editItem(g, c, it, root);
        else if (act === 'del') delItem(g, c, it, root);
        else if (act === 'viewimg') {
          if (it.images && it.images.length) Store.mediaURL(it.images[0]).then(function (u) { if (u) UI.lightbox(u, it.name); });
        }
        return;
      }
      if (!head) return;
      var group = head.closest('.group');
      var g2 = findGroup(group.getAttribute('data-gid'));
      var act2 = e.target.getAttribute('data-act');
      if (!act2) { group.classList.toggle('is-open'); return; }
      if (act2 === 'addcat') editCat(g2, null, root);
      else if (act2 === 'additem') editItem(g2, g2.cats[0], null, root);
      else if (act2 === 'tpl') openTemplatePicker(g2, root);
      else if (act2 === 'rename') editGroup(g2, root);
      else if (act2 === 'delgroup') delGroup(g2, root);
      else if (act2 === 'renamecat') {
        var cat = findCat(g2, e.target.closest('.cat').getAttribute('data-cid'));
        editCat(g2, cat, root);
      }
      else if (act2 === 'delcat') {
        var cat2 = findCat(g2, e.target.closest('.cat').getAttribute('data-cid'));
        delCat(g2, cat2, root);
      }
    });
  }

  /* ---------- 分组 ---------- */
  function editGroup(g, root) {
    root = root || document.getElementById('view-furniture');
    var isNew = !g;
    g = g || { id: Store.uid('fu'), name: '', cats: [] };
    var body = document.createElement('div');
    body.innerHTML = '<div class="field"><label>空间名称</label>' +
      '<input type="text" id="gName" placeholder="如：客厅、主卧、厨房、卫浴、阳台…" value="' + esc(g.name) + '">' +
      '<p class="hint">先按空间分组，每个空间里再放沙发、椅子、鱼缸、窗帘、牙刷这些品类。</p></div>';
    UI.openDrawer({
      title: isNew ? '新建空间' : '重命名空间',
      body: body,
      actions: [
        isNew ? null : {
          label: '删除', kind: 'danger', onClick: function () { UI.closeDrawer(); delGroup(g, root); }
        },
        {
          label: '保存', kind: 'primary', onClick: function () {
            g.name = body.querySelector('#gName').value.trim() || '未命名空间';
            if (isNew) groups().push(g);
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已保存', 'ok'); });
          }
        }
      ].filter(Boolean)
    });
  }

  function delGroup(g, root) {
    UI.confirmBox({
      title: '删除空间', message: '删除「' + g.name + '」及其下所有品类、物品？',
      detail: '相关照片会一起清理。', confirmLabel: '删除', danger: true
    }).then(function (ok) {
      if (!ok) return;
      g.cats.forEach(function (c) { c.items.forEach(function (i) { (i.images || []).forEach(Store.delMedia); }); });
      groups().splice(groups().indexOf(g), 1);
      Store.save().then(function () { render(root); UI.toast('已删除'); });
    });
  }

  /* ---------- 品类 ---------- */
  function editCat(g, c, root) {
    root = root || document.getElementById('view-furniture');
    var isNew = !c;
    c = c || { id: Store.uid('cat'), name: '', items: [] };
    var body = document.createElement('div');
    body.innerHTML = '<div class="field"><label>品类名称</label>' +
      '<input type="text" id="cName" placeholder="如：沙发茶几、电视影音、水景、日用细物…" value="' + esc(c.name) + '">' +
      '<p class="hint">品类是大模块，比如「客厅」里放「沙发茶几」「电视影音」「水景」。</p></div>';
    UI.openDrawer({
      title: isNew ? '新增品类' : '重命名品类',
      body: body,
      actions: [
        isNew ? null : {
          label: '删除', kind: 'danger', onClick: function () { UI.closeDrawer(); delCat(g, c, root); }
        },
        {
          label: '保存', kind: 'primary', onClick: function () {
            c.name = body.querySelector('#cName').value.trim() || '未命名品类';
            if (isNew) g.cats.push(c);
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已保存', 'ok'); });
          }
        }
      ].filter(Boolean)
    });
  }

  function delCat(g, c, root) {
    UI.confirmBox({
      title: '删除品类', message: '删除「' + c.name + '」及其下所有物品？',
      confirmLabel: '删除', danger: true
    }).then(function (ok) {
      if (!ok) return;
      c.items.forEach(function (i) { (i.images || []).forEach(Store.delMedia); });
      g.cats.splice(g.cats.indexOf(c), 1);
      Store.save().then(function () { render(root); UI.toast('已删除'); });
    });
  }

  /* ---------- 物品 ---------- */
  function editItem(g, c, it, root) {
    root = root || document.getElementById('view-furniture');
    if (!c) {
      UI.toast('先建一个品类，再往里加物品', 'err');
      return;
    }
    var isNew = !it;
    it = it || { id: Store.uid('it'), name: '', brand: '', spec: '', color: '', price: 0, qty: 1, note: '', images: [], fields: [] };
    var body = document.createElement('div');
    body.innerHTML =
      '<div class="field"><label>物品名称</label><input type="text" id="iName" placeholder="如：云栖意式真皮沙发 / 电动牙刷 / 竹盐牙膏" value="' + esc(it.name) + '"></div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>品牌 / 厂商</label><input type="text" id="iBrand" value="' + esc(it.brand) + '"></div>' +
      '  <div class="field"><label>规格尺寸</label><input type="text" id="iSpec" placeholder="如：3200×980×780mm" value="' + esc(it.spec) + '"></div>' +
      '</div>' +
      '<div class="grid3">' +
      '  <div class="field"><label>单价（¥）</label><input type="number" id="iPrice" min="0" step="0.01" value="' + (it.price || '') + '"></div>' +
      '  <div class="field"><label>数量</label><input type="number" id="iQty" min="1" step="1" value="' + (it.qty || 1) + '"></div>' +
      '  <div class="field"><label>颜色</label><input type="text" id="iColor" value="' + esc(it.color) + '"></div>' +
      '</div>' +
      '<div class="field"><label>照片</label>' +
      '<div class="dropzone" id="dzItem"><span class="dz-glyph">图</span>点击选择，或把图片拖进来</div>' +
      '<div class="thumbs" id="thItem"></div></div>' +
      '<div class="field"><label>备注</label><textarea id="iNote" placeholder="放在哪、什么颜色、售后…">' + esc(it.note) + '</textarea></div>' +
      '<div class="field"><label>自定义字段</label><div id="kvItem"></div></div>';

    var ids = (it.images || []).slice();
    var kv;

    UI.openDrawer({
      title: isNew ? '新增物品' : '编辑物品',
      body: body,
      onOpen: function (b) {
        var th = b.querySelector('#thItem');
        function redraw() { UI.renderThumbs(th, ids, function (id) { ids = ids.filter(function (x) { return x !== id; }); }); }
        redraw();
        UI.bindDropzone(b.querySelector('#dzItem'), function (files) {
          Promise.all(files.map(function (f) { return Store.addMedia(f).then(function (id) { ids.push(id); }); }))
            .then(function () { redraw(); UI.toast('照片已存入本机', 'ok'); });
        });
        kv = UI.kvEditor(b.querySelector('#kvItem'), it.fields || []);
      },
      actions: [
        isNew ? null : {
          label: '删除', kind: 'danger', onClick: function () { UI.closeDrawer(); delItem(g, c, it, root); }
        },
        {
          label: '保存', kind: 'primary', onClick: function () {
            var b = document.getElementById('drawerBody');
            it.name = b.querySelector('#iName').value.trim() || '未命名物品';
            it.brand = b.querySelector('#iBrand').value.trim();
            it.spec = b.querySelector('#iSpec').value.trim();
            it.color = b.querySelector('#iColor').value.trim();
            it.price = Number(b.querySelector('#iPrice').value) || 0;
            it.qty = Math.max(1, Number(b.querySelector('#iQty').value) || 1);
            it.note = b.querySelector('#iNote').value.trim();
            it.images = ids;
            it.fields = (kv ? kv.get() : []).filter(function (f) { return f.k; });
            if (isNew) c.items.push(it);
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已保存', 'ok'); });
          }
        }
      ].filter(Boolean)
    });
  }

  function delItem(g, c, it, root) {
    UI.confirmBox({
      title: '删除物品', message: '删除「' + it.name + '」？', confirmLabel: '删除', danger: true
    }).then(function (ok) {
      if (!ok) return;
      (it.images || []).forEach(Store.delMedia);
      c.items.splice(c.items.indexOf(it), 1);
      Store.save().then(function () { render(root); UI.toast('已删除'); });
    });
  }

  function exportCSV() {
    var headers = ['空间', '品类', '名称', '品牌', '规格', '颜色', '单价(元)', '数量', '小计(元)', '备注'];
    var rows = [];
    allItems().forEach(function (x) {
      rows.push([x.g.name, x.c.name, x.i.name, x.i.brand, x.i.spec, x.i.color, x.i.price, x.i.qty, itemTotal(x.i), x.i.note]);
    });
    UI.download('赭山府-家具清单.csv', UI.toCSV(headers, rows), 'text/csv;charset=utf-8');
    UI.toast('家具清单 CSV 已导出', 'ok');
  }

  global.Furniture = {
    render: render, exportCSV: exportCSV, allItems: allItems, itemTotal: itemTotal,
    groupTotal: groupTotal, groups: groups,
    editItem: editItem, editGroup: editGroup, editCat: editCat,
    templates: TEMPLATES
  };
})(window);

/* ============================================================
   赭山府 · 模块三：车位规划
   结构：车库分区 → 车位组（行列 + 通道）→ 车位（编号/类型/价格/状态）
   附带按真实尺寸绘制的车位平面图。
   ============================================================ */
(function (global) {
  'use strict';
  var $ = UI.$, esc = UI.esc;

  var STATUS = {
    free: { label: '空闲', cls: 'sp-free' },
    sold: { label: '已售', cls: 'sp-sold' },
    rent: { label: '已租', cls: 'sp-rent' }
  };

  function zones() { return Store.state.parking; }

  function zoneStats(z) {
    var s = { total: z.spots.length, sold: 0, rent: 0, free: 0, value: 0, rentSum: 0 };
    z.spots.forEach(function (sp) {
      if (sp.status === 'sold') { s.sold++; s.value += Number(sp.price) || 0; }
      else if (sp.status === 'rent') { s.rent++; s.rentSum += Number(sp.rent) || 0; }
      else s.free++;
    });
    return s;
  }

  function statbar() {
    var zs = zones();
    var total = { total: 0, sold: 0, rent: 0, free: 0, value: 0, rentSum: 0 };
    zs.forEach(function (z) {
      var s = zoneStats(z);
      Object.keys(total).forEach(function (k) { total[k] += s[k]; });
    });
    return '<div class="statbar">' +
      '<div><b>' + total.total + '</b><span>车位总数</span></div>' +
      '<div><b>' + total.free + '</b><span>空闲</span></div>' +
      '<div><b>' + total.sold + '</b><span>已售</span></div>' +
      '<div><b>' + total.rent + '</b><span>已租</span></div>' +
      '<div><b>' + UI.money(total.value).replace('¥', '') + '</b><span>车位市值</span></div>' +
      '<div><b>' + UI.money(total.rentSum).replace('¥', '') + '</b><span>月租金</span></div>' +
      '</div>';
  }

  function spotHTML(z, sp) {
    var st = STATUS[sp.status] || STATUS.free;
    return '<div class="spot" data-zid="' + z.id + '" data-sid="' + sp.id + '">' +
      (sp.images && sp.images.length ? '<img class="sp-photo" alt="" data-media="' + sp.images[0] + '">' : '') +
      '<span class="sp-state ' + st.cls + '">' + st.label + '</span>' +
      '<div class="sp-no">' + esc(sp.no) + '</div>' +
      '<div class="sp-meta">' + esc(sp.type || '车位') +
      (sp.width ? ' · ' + sp.width + '×' + sp.length + 'm' : '') +
      (sp.status === 'sold' && sp.price ? '<br>' + UI.money(sp.price) : '') +
      (sp.status === 'rent' && sp.rent ? '<br>月租 ' + UI.money(sp.rent) : '') +
      (sp.note ? '<br>' + esc(sp.note) : '') + '</div>' +
      '</div>';
  }

  function zoneHTML(z, i) {
    var s = zoneStats(z);
    var open = i === 0 ? ' is-open' : '';
    return '<section class="group' + open + '" data-zid="' + z.id + '">' +
      '<div class="group-head">' +
      '  <span class="chev">▶</span>' +
      '  <h4>' + esc(z.name) + '</h4>' +
      '  <span class="g-meta">' + s.total + ' 个 · 空闲 ' + s.free + ' · 已售 ' + s.sold + ' · 已租 ' + s.rent + '</span>' +
      '  <div class="g-actions">' +
      '    <button class="btn sm" data-act="addspot">+ 车位</button>' +
      '    <button class="btn sm" data-act="batch">批量生成</button>' +
      '    <button class="btn sm" data-act="planpng">导出平面图</button>' +
      '    <button class="icon-btn" data-act="rename" title="重命名">✎</button>' +
      '    <button class="icon-btn" data-act="delzone" title="删除">✕</button>' +
      '  </div>' +
      '</div>' +
      '<div class="group-body">' +
      '  <div class="grid3" style="margin-bottom:16px">' +
      '    <div class="field" style="margin:0"><label>车位列数</label><input type="number" data-p="cols" min="1" max="40" value="' + (z.cols || 4) + '"></div>' +
      '    <div class="field" style="margin:0"><label>车位行数</label><input type="number" data-p="rows" min="1" max="40" value="' + (z.rows || 3) + '"></div>' +
      '    <div class="field" style="margin:0"><label>通道宽度（m）</label><input type="number" data-p="aisle" min="0" step="0.1" value="' + (z.aisle || 6) + '"></div>' +
      '  </div>' +
      '  <div class="grid2" style="margin-bottom:16px">' +
      '    <div class="field" style="margin:0"><label>车位宽（m）</label><input type="number" data-p="cellW" min="1" step="0.1" value="' + (z.cellW || 2.5) + '"></div>' +
      '    <div class="field" style="margin:0"><label>车位长（m）</label><input type="number" data-p="cellL" min="2" step="0.1" value="' + (z.cellL || 5.3) + '"></div>' +
      '  </div>' +
      '  <canvas class="plan-canvas" data-plan="' + z.id + '" height="260"></canvas>' +
      '  <p class="hint">平面图按上面的真实尺寸绘制，改数字即时重画。车位状态不同，颜色也不同。</p>' +
      '  <div class="spot-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-top:18px">' +
      z.spots.map(function (sp) { return spotHTML(z, sp); }).join('') +
      '</div>' +
      (!z.spots.length ? '<p style="color:var(--muted);font-size:12.5px;margin-top:16px">还没有车位，点“批量生成”按行列一键铺出来，或“+ 车位”单独加。</p>' : '') +
      '</div></section>';
  }

  function render(root) {
    var zs = zones();
    var html = '<div class="panel-head">' +
      '<h2 class="panel-title">车位规划<small>PARKING · 车位、尺寸与平面图</small></h2>' +
      '<div class="panel-actions">' +
      '  <button class="btn" id="pkCSV">导出 CSV</button>' +
      '  <button class="btn" id="pkZIP">导出全项目</button>' +
      '  <button class="btn primary" id="pkAdd">+ 新建车库</button>' +
      '</div></div>' + statbar();

    if (!zs.length) {
      html += '<div class="empty"><span class="em-glyph">位</span><h4>还没有车位</h4>' +
        '<p>建一个车库分区，填好行列和车位尺寸，<br>平面图会自动画出来。</p>' +
        '<button class="btn primary" id="pkAdd2">+ 新建车库</button></div>';
    } else {
      html += '<div id="pkZones">' + zs.map(zoneHTML).join('') + '</div>';
    }
    root.innerHTML = html;
    bind(root);
    drawAll(root);
    fillMedia(root);
  }

  function fillMedia(root) {
    UI.$$('img[data-media]', root).forEach(function (img) {
      Store.mediaURL(img.getAttribute('data-media')).then(function (u) { if (u) img.src = u; });
    });
  }

  function findZone(id) { return zones().filter(function (z) { return z.id === id; })[0]; }

  function bind(root) {
    var add = root.querySelector('#pkAdd') || root.querySelector('#pkAdd2');
    if (add) add.addEventListener('click', function () { editZone(null, root); });
    var csv = root.querySelector('#pkCSV');
    if (csv) csv.addEventListener('click', exportCSV);
    var zip = root.querySelector('#pkZIP');
    if (zip) zip.addEventListener('click', function () { Exporter.exportProjectZip(); });

    root.addEventListener('click', function (e) {
      var head = e.target.closest('.group-head');
      var spot = e.target.closest('.spot');
      if (spot) {
        var z = findZone(spot.getAttribute('data-zid'));
        var sp = z.spots.filter(function (x) { return x.id === spot.getAttribute('data-sid'); })[0];
        editSpot(z, sp, root);
        return;
      }
      if (!head) return;
      var zone = findZone(head.closest('.group').getAttribute('data-zid'));
      var act = e.target.getAttribute('data-act');
      if (!act) { head.closest('.group').classList.toggle('is-open'); return; }
      if (act === 'addspot') editSpot(zone, null, root);
      else if (act === 'batch') batchGenerate(zone, root);
      else if (act === 'planpng') Exporter.parkingPlanPNG(zone);
      else if (act === 'rename') editZone(zone, root);
      else if (act === 'delzone') delZone(zone, root);
    });

    root.addEventListener('input', function (e) {
      var p = e.target.getAttribute('data-p');
      if (!p) return;
      var zone = findZone(e.target.closest('.group').getAttribute('data-zid'));
      if (!zone) return;
      zone[p] = Number(e.target.value) || 0;
      var cv = root.querySelector('canvas[data-plan="' + zone.id + '"]');
      if (cv) drawPlan(cv, zone);
    });
    root.addEventListener('change', function (e) {
      if (e.target.getAttribute('data-p')) Store.save();
    });
  }

  /* ---------- 车位平面图 ----------
     画法：每一排（bank）横向展开，排与排之间留出通道。
     这样 4×3 的车库也能占满画布，而不会被压成左上角一小块。 */
  function drawPlan(canvas, z, opts) {
    opts = opts || {};
    var dpr = opts.dpr || window.devicePixelRatio || 1;
    var w = opts.width || canvas.clientWidth || 700;
    var cols = Math.max(1, z.cols || 1), rows = Math.max(1, z.rows || 1);
    var cw = z.cellW || 2.5, cl = z.cellL || 5.3, aisle = z.aisle || 0;

    var bankW = cols * cw;
    var totalW = rows * bankW + Math.max(0, rows - 1) * aisle;
    var totalH = cl;

    var padL = 44, padR = 18, padT = 44, padB = 44;
    var maxH = opts.maxH || 460;
    var scale = Math.min((w - padL - padR) / totalW, (maxH - padT - padB) / totalH);
    if (!isFinite(scale) || scale <= 0) scale = 1;

    var h = Math.round(totalH * scale + padT + padB);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (!opts.width) canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var ink = getComputedStyle(document.documentElement).getPropertyValue('--bone').trim() || '#F0E7DA';
    var muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#A4917E';
    var ochre = getComputedStyle(document.documentElement).getPropertyValue('--ochre').trim() || '#C75B2B';
    var ink2 = getComputedStyle(document.documentElement).getPropertyValue('--ink-2').trim() || '#1B1512';

    // 底色烤进画布，导出的 PNG 单独打开也是可读的
    ctx.fillStyle = ink2;
    ctx.fillRect(0, 0, w, h);

    // 标题
    ctx.fillStyle = ochre;
    ctx.font = '600 13px "Noto Serif SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(z.name + ' · 车位平面图', padL - 26, 22);
    ctx.fillStyle = muted;
    ctx.font = '11px "Barlow Condensed", sans-serif';
    ctx.fillText(totalW.toFixed(1) + 'm × ' + totalH.toFixed(1) + 'm   ' + cols + '×' + rows + ' 位   通道 ' + aisle.toFixed(1) + 'm', padL + 150, 22);

    var ox = padL, oy = padT;

    // 通道（斜线阴影带）
    for (var r = 0; r < rows - 1; r++) {
      var ax = ox + ((r + 1) * bankW + r * aisle) * scale;
      ctx.save();
      ctx.beginPath(); ctx.rect(ax, oy, aisle * scale, totalH * scale); ctx.clip();
      ctx.strokeStyle = 'rgba(240,201,122,.20)'; ctx.lineWidth = 1;
      for (var y = -40; y < totalH * scale + 40; y += 9) {
        ctx.beginPath(); ctx.moveTo(ax, oy + y); ctx.lineTo(ax + aisle * scale, oy + y - aisle * scale); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(240,201,122,.30)';
      ctx.strokeRect(ax, oy, aisle * scale, totalH * scale);
      ctx.fillStyle = muted; ctx.font = '10px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(ax + aisle * scale / 2, oy + totalH * scale / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('通道 ' + aisle.toFixed(1) + 'm', 0, 3);
      ctx.restore();
    }

    // 车位
    var spots = z.spots || [];
    var byCell = {};
    spots.forEach(function (sp) {
      var m = /^([A-Za-z]+)-?(\d+)/.exec(sp.no || '');
      var n = m ? parseInt(m[2], 10) : 1;
      var bank = Math.floor((n - 1) / cols);
      var col = (n - 1) % cols;
      byCell[bank + '_' + col] = sp;
    });

    for (var rr = 0; rr < rows; rr++) {
      var bx = ox + rr * (bankW + aisle) * scale;
      for (var cc = 0; cc < cols; cc++) {
        var x = bx + cc * cw * scale;
        var y = oy;
        var sp = byCell[rr + '_' + cc];
        var fill = 'rgba(240,201,122,.07)', stroke = 'rgba(240,201,122,.45)';
        if (sp) {
          if (sp.status === 'sold') { fill = 'rgba(194,72,60,.28)'; stroke = '#C2483C'; }
          else if (sp.status === 'rent') { fill = 'rgba(240,201,122,.22)'; stroke = '#F0C97A'; }
          else { fill = 'rgba(90,167,158,.22)'; stroke = '#5AA79E'; }
        }
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, cw * scale, totalH * scale);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = sp ? 1.5 : 1;
        ctx.strokeRect(x, y, cw * scale, totalH * scale);

        if (sp) {
          ctx.fillStyle = ink;
          ctx.font = '600 13px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sp.no, x + cw * scale / 2, y + totalH * scale / 2 - 3);
          ctx.fillStyle = muted;
          ctx.font = '10px "Barlow Condensed", sans-serif';
          ctx.fillText(cw.toFixed(1) + '×' + cl.toFixed(1) + 'm', x + cw * scale / 2, y + totalH * scale / 2 + 13);
        } else {
          ctx.fillStyle = 'rgba(240,201,122,.30)';
          ctx.font = '10px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('空位', x + cw * scale / 2, y + totalH * scale / 2 + 3);
        }
      }
      // 排号
      ctx.fillStyle = muted;
      ctx.font = '10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('第 ' + (rr + 1) + ' 排', bx + bankW * scale / 2, oy + totalH * scale + 16);
    }

    // 尺寸标注（底部）
    var by = oy + totalH * scale;
    ctx.strokeStyle = 'rgba(240,201,122,.45)';
    ctx.fillStyle = muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ox, by + 26); ctx.lineTo(ox + totalW * scale, by + 26);
    ctx.moveTo(ox, by + 22); ctx.lineTo(ox, by + 30);
    ctx.moveTo(ox + totalW * scale, by + 22); ctx.lineTo(ox + totalW * scale, by + 30);
    ctx.stroke();
    ctx.font = '10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(totalW.toFixed(1) + ' m', ox + totalW * scale / 2, by + 40);

    // 指北针
    var nx = w - 30, ny = padT + 18;
    ctx.strokeStyle = ochre; ctx.fillStyle = ochre;
    ctx.beginPath(); ctx.arc(nx, ny, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(nx, ny - 8); ctx.lineTo(nx - 4, ny + 5); ctx.lineTo(nx + 4, ny + 5); ctx.closePath(); ctx.fill();
    ctx.font = '10px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('N', nx, ny + 23);
  }

  function drawAll(root) {
    zones().forEach(function (z) {
      var cv = root.querySelector('canvas[data-plan="' + z.id + '"]');
      if (cv) drawPlan(cv, z);
    });
  }

  /* ---------- 分区编辑 ---------- */
  function editZone(z, root) {
    root = root || document.getElementById('view-parking');
    var isNew = !z;
    z = z || { id: Store.uid('pk'), name: '', cols: 4, rows: 3, aisle: 6, cellW: 2.5, cellL: 5.3, gate: '', spots: [] };
    var body = document.createElement('div');
    body.innerHTML = '<div class="field"><label>车库 / 分区名称</label>' +
      '<input type="text" id="zName" placeholder="如：地下一层 · B区" value="' + esc(z.name) + '"></div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>车位列数</label><input type="number" id="zCols" min="1" max="40" value="' + (z.cols || 4) + '"></div>' +
      '  <div class="field"><label>车位行数</label><input type="number" id="zRows" min="1" max="40" value="' + (z.rows || 3) + '"></div>' +
      '</div>' +
      '<div class="grid3">' +
      '  <div class="field"><label>车位宽（m）</label><input type="number" id="zCW" min="1" step="0.1" value="' + (z.cellW || 2.5) + '"></div>' +
      '  <div class="field"><label>车位长（m）</label><input type="number" id="zCL" min="2" step="0.1" value="' + (z.cellL || 5.3) + '"></div>' +
      '  <div class="field"><label>通道（m）</label><input type="number" id="zAisle" min="0" step="0.1" value="' + (z.aisle || 6) + '"></div>' +
      '</div>';
    UI.openDrawer({
      title: isNew ? '新建车库分区' : '编辑分区',
      body: body,
      actions: [
        isNew ? null : { label: '删除', kind: 'danger', onClick: function () { UI.closeDrawer(); delZone(z, root); } },
        {
          label: '保存', kind: 'primary', onClick: function () {
            z.name = body.querySelector('#zName').value.trim() || '未命名分区';
            z.cols = Number(body.querySelector('#zCols').value) || 4;
            z.rows = Number(body.querySelector('#zRows').value) || 3;
            z.cellW = Number(body.querySelector('#zCW').value) || 2.5;
            z.cellL = Number(body.querySelector('#zCL').value) || 5.3;
            z.aisle = Number(body.querySelector('#zAisle').value) || 0;
            if (isNew) zones().push(z);
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已保存', 'ok'); });
          }
        }
      ].filter(Boolean)
    });
  }

  function delZone(z, root) {
    UI.confirmBox({
      title: '删除分区', message: '删除「' + z.name + '」及其下所有车位？',
      confirmLabel: '删除', danger: true
    }).then(function (ok) {
      if (!ok) return;
      z.spots.forEach(function (sp) { (sp.images || []).forEach(Store.delMedia); });
      zones().splice(zones().indexOf(z), 1);
      Store.save().then(function () { render(root); UI.toast('已删除'); });
    });
  }

  /* ---------- 批量生成车位 ---------- */
  function batchGenerate(z, root) {
    var body = document.createElement('div');
    var prefix = (z.name || 'Z').match(/[A-Za-z]+/);
    body.innerHTML =
      '<div class="field"><label>编号前缀</label><input type="text" id="bPrefix" value="' + esc(prefix ? prefix[0] : 'A') + '"></div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>起始编号</label><input type="number" id="bStart" min="1" value="1"></div>' +
      '  <div class="field"><label>生成数量</label><input type="number" id="bCount" min="1" value="' + Math.max(1, (z.cols || 4) * (z.rows || 3)) + '"></div>' +
      '</div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>产权车位单价（¥）</label><input type="number" id="bPrice" min="0" value="280000"></div>' +
      '  <div class="field"><label>租赁月租（¥）</label><input type="number" id="bRent" min="0" value="600"></div>' +
      '</div>' +
      '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:var(--muted);margin-top:6px">' +
      '<input type="checkbox" id="bType" checked style="width:auto"> 生成时全部标为「产权」</label>';
    UI.openDrawer({
      title: '批量生成车位',
      body: body,
      actions: [
        {
          label: '生成', kind: 'primary', onClick: function () {
            var p = body.querySelector('#bPrefix').value.trim() || 'A';
            var start = Number(body.querySelector('#bStart').value) || 1;
            var count = Math.max(1, Number(body.querySelector('#bCount').value) || 1);
            var price = Number(body.querySelector('#bPrice').value) || 0;
            var rent = Number(body.querySelector('#bRent').value) || 0;
            var own = body.querySelector('#bType').checked;
            for (var i = 0; i < count; i++) {
              z.spots.push({
                id: Store.uid('sp'), no: p + '-' + String(start + i).padStart(2, '0'),
                type: own ? '产权' : '租赁', price: own ? price : 0, rent: own ? 0 : rent,
                status: 'free', note: '', width: z.cellW, length: z.cellL,
                images: [], fields: []
              });
            }
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已生成 ' + count + ' 个车位', 'ok'); });
          }
        }
      ]
    });
  }

  /* ---------- 单个车位 ---------- */
  function editSpot(z, sp, root) {
    root = root || document.getElementById('view-parking');
    var isNew = !sp;
    sp = sp || { id: Store.uid('sp'), no: '', type: '产权', price: 0, rent: 0, status: 'free', note: '', width: z.cellW, length: z.cellL, images: [], fields: [] };
    var body = document.createElement('div');
    body.innerHTML =
      '<div class="grid2">' +
      '  <div class="field"><label>车位编号</label><input type="text" id="sNo" value="' + esc(sp.no) + '"></div>' +
      '  <div class="field"><label>类型</label><select id="sType">' +
      ['产权', '租赁', '人防', '充电位'].map(function (t) { return '<option' + (sp.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
      '</select></div>' +
      '</div>' +
      '<div class="grid3">' +
      '  <div class="field"><label>宽（m）</label><input type="number" id="sW" step="0.1" min="1" value="' + (sp.width || z.cellW || 2.5) + '"></div>' +
      '  <div class="field"><label>长（m）</label><input type="number" id="sL" step="0.1" min="2" value="' + (sp.length || z.cellL || 5.3) + '"></div>' +
      '  <div class="field"><label>状态</label><select id="sStatus">' +
      ['free', 'sold', 'rent'].map(function (s) { return '<option value="' + s + '"' + (sp.status === s ? ' selected' : '') + '>' + STATUS[s].label + '</option>'; }).join('') +
      '</select></div>' +
      '</div>' +
      '<div class="grid2">' +
      '  <div class="field"><label>售价（¥）</label><input type="number" id="sPrice" min="0" value="' + (sp.price || '') + '"></div>' +
      '  <div class="field"><label>月租金（¥）</label><input type="number" id="sRent" min="0" value="' + (sp.rent || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>照片</label><div class="dropzone" id="dzSpot"><span class="dz-glyph">图</span>点击选择或拖入图片</div><div class="thumbs" id="thSpot"></div></div>' +
      '<div class="field"><label>备注</label><textarea id="sNote">' + esc(sp.note) + '</textarea></div>' +
      '<div class="field"><label>自定义字段</label><div id="kvSpot"></div></div>';

    var ids = (sp.images || []).slice();
    var kv;
    UI.openDrawer({
      title: isNew ? '新增车位' : '编辑车位',
      body: body,
      onOpen: function (b) {
        var th = b.querySelector('#thSpot');
        function redraw() { UI.renderThumbs(th, ids, function (id) { ids = ids.filter(function (x) { return x !== id; }); }); }
        redraw();
        UI.bindDropzone(b.querySelector('#dzSpot'), function (files) {
          Promise.all(files.map(function (f) { return Store.addMedia(f).then(function (id) { ids.push(id); }); }))
            .then(function () { redraw(); UI.toast('照片已存入本机', 'ok'); });
        });
        kv = UI.kvEditor(b.querySelector('#kvSpot'), sp.fields || []);
      },
      actions: [
        isNew ? null : {
          label: '删除', kind: 'danger', onClick: function () {
            UI.closeDrawer();
            (sp.images || []).forEach(Store.delMedia);
            z.spots.splice(z.spots.indexOf(sp), 1);
            Store.save().then(function () { render(root); UI.toast('已删除'); });
          }
        },
        {
          label: '保存', kind: 'primary', onClick: function () {
            var b = document.getElementById('drawerBody');
            sp.no = b.querySelector('#sNo').value.trim() || '未编号';
            sp.type = b.querySelector('#sType').value;
            sp.width = Number(b.querySelector('#sW').value) || 0;
            sp.length = Number(b.querySelector('#sL').value) || 0;
            sp.status = b.querySelector('#sStatus').value;
            sp.price = Number(b.querySelector('#sPrice').value) || 0;
            sp.rent = Number(b.querySelector('#sRent').value) || 0;
            sp.note = b.querySelector('#sNote').value.trim();
            sp.images = ids;
            sp.fields = (kv ? kv.get() : []).filter(function (f) { return f.k; });
            if (isNew) z.spots.push(sp);
            Store.save().then(function () { UI.closeDrawer(); render(root); UI.toast('已保存', 'ok'); });
          }
        }
      ].filter(Boolean)
    });
  }

  function exportCSV() {
    var headers = ['车库分区', '车位编号', '类型', '状态', '宽(m)', '长(m)', '售价(元)', '月租(元)', '备注'];
    var rows = [];
    zones().forEach(function (z) {
      z.spots.forEach(function (sp) {
        rows.push([z.name, sp.no, sp.type, (STATUS[sp.status] || STATUS.free).label, sp.width, sp.length, sp.price, sp.rent, sp.note]);
      });
    });
    UI.download('赭山府-车位清单.csv', UI.toCSV(headers, rows), 'text/csv;charset=utf-8');
    UI.toast('车位 CSV 已导出', 'ok');
  }

  global.Parking = {
    render: render, exportCSV: exportCSV, drawPlan: drawPlan, zoneStats: zoneStats, zones: zones,
    editSpot: editSpot, editZone: editZone, batchGenerate: batchGenerate
  };
})(window);

/* ============================================================
   赭山府 · 核价总表
   把三个模块里所有标了价的东西摊到一张纸上：小计、小计、总计。
   ============================================================ */
(function (global) {
  'use strict';
  var esc = UI.esc;

  function totals() {
    var s = Store.state;
    var planTotal = s.floorplans.reduce(function (a, c) { return a + (Number(c.price) || 0); }, 0);
    var fuTotal = Furniture.groups().reduce(function (a, g) { return a + Furniture.groupTotal(g); }, 0);
    var spotSale = 0, rentTotal = 0, spotCount = 0;
    s.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        spotCount++;
        if (sp.status === 'sold') spotSale += Number(sp.price) || 0;
        if (sp.status === 'rent') rentTotal += Number(sp.rent) || 0;
      });
    });
    return {
      planTotal: planTotal, fuTotal: fuTotal, spotSale: spotSale, rentTotal: rentTotal,
      spotCount: spotCount, total: planTotal + fuTotal + spotSale,
      items: Furniture.allItems().length, plans: s.floorplans.length
    };
  }

  function statusLabel(sp) {
    return sp.status === 'sold' ? '已售' : sp.status === 'rent' ? '已租' : '空闲';
  }

  function planTable() {
    var s = Store.state;
    if (!s.floorplans.length) return '';
    var rows = s.floorplans.map(function (c) {
      var unit = c.area > 0 ? Math.round(c.price / c.area) : 0;
      return '<tr>' +
        '<td>' + esc(c.name) + '</td>' +
        '<td class="muted">' + esc(c.layout || '—') + (c.orientation ? ' · ' + esc(c.orientation) + '向' : '') + '</td>' +
        '<td class="num">' + (c.area || 0) + '</td>' +
        '<td class="num">' + (unit ? unit.toLocaleString('zh-CN') : '—') + '</td>' +
        '<td class="num">' + UI.money(c.price) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="price-head"><h3>户型清单<span class="ph-sub" style="display:block">FLOOR PLAN · ' +
      s.floorplans.length + ' 套</span></h3></div>' +
      '<table class="ptable"><thead><tr><th>户型</th><th>结构 / 朝向</th><th style="text-align:right">面积 ㎡</th>' +
      '<th style="text-align:right">单价 元/㎡</th><th style="text-align:right">总价</th></tr></thead><tbody>' +
      rows +
      '<tr class="total"><td>户型合计</td><td></td><td class="num">' +
      s.floorplans.reduce(function (a, c) { return a + (Number(c.area) || 0); }, 0) + '</td><td></td>' +
      '<td class="num">' + UI.money(totals().planTotal) + '</td></tr>' +
      '</tbody></table>';
  }

  function furnitureTable() {
    var gs = Furniture.groups();
    if (!gs.length) return '';
    var body = '', grand = 0;
    gs.forEach(function (g) {
      var gsum = 0;
      body += '<tr class="grp"><td colspan="4">' + esc(g.name) + '</td>' +
        '<td class="num">' + UI.money(Furniture.groupTotal(g)) + '</td></tr>';
      g.cats.forEach(function (c) {
        var csum = 0;
        c.items.forEach(function (it) {
          var sub = Furniture.itemTotal(it);
          csum += sub; gsum += sub;
          body += '<tr>' +
            '<td style="padding-left:26px">' + esc(it.name) + '</td>' +
            '<td class="muted">' + esc(c.name) + (it.brand ? ' · ' + esc(it.brand) : '') + (it.spec ? ' · ' + esc(it.spec) : '') + '</td>' +
            '<td class="num">' + UI.money(it.price) + '</td>' +
            '<td class="num">' + it.qty + '</td>' +
            '<td class="num">' + UI.money(sub) + '</td>' +
            '</tr>';
        });
        if (c.items.length) {
          body += '<tr class="sum"><td style="padding-left:26px" class="muted">小计 · ' + esc(c.name) + '</td><td></td><td></td><td></td>' +
            '<td class="num">' + UI.money(csum) + '</td></tr>';
        }
      });
      grand += gsum;
      body += '<tr class="sum"><td>' + esc(g.name) + ' 小计</td><td></td><td></td><td></td>' +
        '<td class="num">' + UI.money(gsum) + '</td></tr>';
    });
    return '<div class="price-head"><h3>家具清单<span class="ph-sub" style="display:block">FURNITURE · ' +
      Furniture.allItems().length + ' 件物品</span></h3></div>' +
      '<table class="ptable"><thead><tr><th>物品</th><th>品类 / 品牌 / 规格</th>' +
      '<th style="text-align:right">单价</th><th style="text-align:right">数量</th><th style="text-align:right">小计</th>' +
      '</tr></thead><tbody>' + body +
      '<tr class="total"><td>家具合计</td><td></td><td></td><td></td><td class="num">' + UI.money(grand) + '</td></tr>' +
      '</tbody></table>';
  }

  function parkingTable() {
    var zs = Store.state.parking;
    if (!zs.length) return '';
    var body = '', sale = 0, rent = 0;
    zs.forEach(function (z) {
      var zSale = 0, zRent = 0;
      body += '<tr class="grp"><td colspan="4">' + esc(z.name) + '</td><td class="num">' +
        UI.money(zSale) + '</td></tr>';
      z.spots.forEach(function (sp) {
        var isRent = sp.status === 'rent';
        var val = isRent ? (Number(sp.rent) || 0) : (Number(sp.price) || 0);
        if (isRent) zRent += val; else zSale += val;
        body += '<tr>' +
          '<td style="padding-left:26px">' + esc(sp.no) + '</td>' +
          '<td class="muted">' + esc(sp.type || '车位') + ' · ' + statusLabel(sp) +
          (sp.width ? ' · ' + sp.width + '×' + sp.length + 'm' : '') + '</td>' +
          '<td class="num">' + (isRent ? '月租 ' + UI.money(sp.rent) : (sp.status === 'sold' ? UI.money(sp.price) : '—')) + '</td>' +
          '<td class="num">' + (sp.note ? esc(sp.note) : '—') + '</td>' +
          '<td class="num">' + (val ? UI.money(val) : '—') + '</td>' +
          '</tr>';
      });
      sale += zSale; rent += zRent;
      body += '<tr class="sum"><td>' + esc(z.name) + ' 小计</td><td></td><td></td><td></td>' +
        '<td class="num">' + UI.money(zSale) + (zRent ? ' + 月租 ' + UI.money(zRent) : '') + '</td></tr>';
    });
    return '<div class="price-head"><h3>车位清单<span class="ph-sub" style="display:block">PARKING · ' +
      totals().spotCount + ' 个车位</span></h3></div>' +
      '<table class="ptable"><thead><tr><th>编号</th><th>类型 / 状态 / 尺寸</th>' +
      '<th style="text-align:right">价格</th><th style="text-align:right">备注</th><th style="text-align:right">小计</th>' +
      '</tr></thead><tbody>' + body +
      '<tr class="total"><td>车位合计</td><td></td><td></td><td></td>' +
      '<td class="num">' + UI.money(sale) + (rent ? ' + 月租 ' + UI.money(rent) : '') + '</td></tr>' +
      '</tbody></table>';
  }

  function render(root) {
    var t = totals();
    var html = '<div class="panel-head">' +
      '<h2 class="panel-title">核价总表<small>PRICE LIST · 所有标价项的合计</small></h2>' +
      '<div class="panel-actions">' +
      '  <button class="btn" id="pcCSV">导出核价单 CSV</button>' +
      '  <button class="btn primary" id="pcPDF">导出核价单 PDF</button>' +
      '</div></div>' +
      '<div class="statbar">' +
      '  <div><b>' + UI.money(t.planTotal).replace('¥', '') + '</b><span>户型总价</span></div>' +
      '  <div><b>' + UI.money(t.fuTotal).replace('¥', '') + '</b><span>家具合计</span></div>' +
      '  <div><b>' + UI.money(t.spotSale).replace('¥', '') + '</b><span>车位售价</span></div>' +
      '  <div><b>' + UI.money(t.rentTotal).replace('¥', '') + '</b><span>月租金</span></div>' +
      '  <div><b>' + UI.money(t.total).replace('¥', '') + '</b><span>项目总价 ¥</span></div>' +
      '</div>' +
      planTable() + furnitureTable() + parkingTable() +
      '<p class="hint" style="margin-top:22px">核价口径：户型按总价计入，家具按「单价 × 数量」计入，车位按已售售价计入、租赁车位单独列为月租金。' +
      '想改数字，直接回各模块编辑，保存后这张表自动重算。</p>';

    root.innerHTML = html;
    var csv = root.querySelector('#pcCSV');
    if (csv) csv.addEventListener('click', exportCSV);
    var pdf = root.querySelector('#pcPDF');
    if (pdf) pdf.addEventListener('click', function () { Exporter.printSheet(); });
  }

  function exportCSV() {
    var s = Store.state;
    var t = totals();
    var lines = [];
    lines.push(['赭山府 核价单', s.meta.project]);
    lines.push(['导出时间', new Date().toLocaleString('zh-CN')]);
    lines.push([]);
    lines.push(['模块', '分组', '名称', '规格 / 备注', '单价', '数量', '小计']);
    s.floorplans.forEach(function (c) {
      lines.push(['户型', '', c.name, c.layout || '', c.price, 1, c.price]);
    });
    lines.push(['户型合计', '', '', '', '', '', t.planTotal]);
    lines.push([]);
    Furniture.allItems().forEach(function (x) {
      lines.push(['家具', x.g.name + ' / ' + x.c.name, x.i.name, [x.i.brand, x.i.spec].filter(Boolean).join(' '), x.i.price, x.i.qty, Furniture.itemTotal(x.i)]);
    });
    lines.push(['家具合计', '', '', '', '', '', t.fuTotal]);
    lines.push([]);
    s.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        var isRent = sp.status === 'rent';
        lines.push(['车位', z.name, sp.no, (sp.type || '车位') + ' · ' + statusLabel(sp), isRent ? sp.rent : sp.price, 1, isRent ? sp.rent : sp.price]);
      });
    });
    lines.push(['车位合计', '', '', '', '', '', t.spotSale]);
    lines.push(['月租金合计', '', '', '', '', '', t.rentTotal]);
    lines.push(['项目总价（户型+家具+车位）', '', '', '', '', '', t.total]);
    UI.download('赭山府-核价单.csv', UI.toCSV(['模块', '分组', '名称', '规格备注', '单价', '数量', '小计'], lines), 'text/csv;charset=utf-8');
    UI.toast('核价单 CSV 已导出', 'ok');
  }

  global.Pricing = { render: render, totals: totals, exportCSV: exportCSV };
})(window);

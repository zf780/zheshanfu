/* ============================================================
   赭山府 · 数据看板
   把三个模块的数字放到一张纸上：山脊图、预算环、库存条。
   ============================================================ */
(function (global) {
  'use strict';
  var esc = UI.esc;

  function totals() {
    var s = Store.state;
    var planTotal = s.floorplans.reduce(function (a, c) { return a + (c.price || 0); }, 0);
    var planArea = s.floorplans.reduce(function (a, c) { return a + (c.area || 0); }, 0);
    var fuTotal = Furniture.groups().reduce(function (a, g) { return a + Furniture.groupTotal(g); }, 0);
    var spotTotal = 0, rentTotal = 0, spotCount = 0;
    s.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        spotCount++;
        if (sp.status === 'sold') spotTotal += Number(sp.price) || 0;
        if (sp.status === 'rent') rentTotal += Number(sp.rent) || 0;
      });
    });
    return {
      planTotal: planTotal, planArea: planArea, fuTotal: fuTotal,
      spotTotal: spotTotal, rentTotal: rentTotal, spotCount: spotCount,
      all: planTotal + fuTotal + spotTotal
    };
  }

  function render(host) {
    var s = Store.state;
    var t = totals();

    var planData = s.floorplans.map(function (c) {
      return { label: c.name.length > 6 ? c.name.slice(0, 6) : c.name, value: c.area || 0, sub: c.area ? Math.round(c.price / c.area) + '元/㎡' : '' };
    });

    var budgetData = [
      { label: '户型总价', value: t.planTotal, color: '#C75B2B' },
      { label: '家具预算', value: t.fuTotal, color: '#F0C97A' },
      { label: '车位市值', value: t.spotTotal, color: '#5AA79E' }
    ];

    var zoneData = s.parking.map(function (z) {
      var st = Parking.zoneStats(z);
      return { label: z.name.length > 8 ? z.name.slice(0, 8) : z.name, value: st.total, color: '#E8934A' };
    });

    var fuTop = Furniture.allItems()
      .map(function (x) { return { label: x.i.name, value: Furniture.itemTotal(x.i), color: '#C75B2B' }; })
      .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);

    host.innerHTML =
      '<div class="chart-grid" style="padding:0 56px 8px">' +
      '  <div class="chart-wrap"><h5>户型面积 · 山脊图</h5><canvas id="dashRidge" height="220"></canvas></div>' +
      '  <div class="chart-wrap"><h5>预算构成</h5><canvas id="dashDonut" height="220"></canvas></div>' +
      '</div>' +
      '<div class="chart-grid" style="padding:0 56px 8px">' +
      '  <div class="chart-wrap"><h5>各车库车位数</h5><canvas id="dashZone" height="' + Math.max(60, zoneData.length * 30) + '"></canvas></div>' +
      '  <div class="chart-wrap"><h5>家具支出 Top 6</h5><canvas id="dashFu" height="' + Math.max(60, fuTop.length * 30) + '"></canvas></div>' +
      '</div>';

    setTimeout(function () {
      if (!planData.length) {
        var c = host.querySelector('#dashRidge');
        if (c) { var x = c.getContext('2d'); x.fillStyle = '#A4917E'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText('还没有户型数据', c.clientWidth / 2, 100); }
      } else {
        Charts.ridge(host.querySelector('#dashRidge'), planData, { fmt: function (v) { return v + '㎡'; } });
      }
      Charts.donut(host.querySelector('#dashDonut'), budgetData, {
        center: UI.money(t.all).replace('¥', ''),
        centerSub: '项目总价',
        fmt: function (v) { return UI.money(v); }
      });
      if (zoneData.length) Charts.bars(host.querySelector('#dashZone'), zoneData, { fmt: function (v) { return v + ' 个'; } });
      if (fuTop.length) Charts.bars(host.querySelector('#dashFu'), fuTop, { fmt: function (v) { return UI.money(v); } });
    }, 30);

    Store.mediaStats().then(function (ms) {
      var el = host.querySelector('#dashStorage');
      if (el) el.innerHTML = '<b>' + ms.count + '</b><span>本地图片 ' + UI.bytes(ms.size) + '</span>';
    });
  }

  function heroStats() {
    var t = totals();
    var items = Furniture.allItems().length;
    return [
      { n: Store.state.floorplans.length, l: '户型方案' },
      { n: t.planArea.toLocaleString('zh-CN'), l: '总面积 ㎡' },
      { n: items, l: '家具条目' },
      { n: t.spotCount, l: '车位' },
      { n: UI.money(t.all).replace('¥', ''), l: '项目总价 ¥' }
    ].map(function (s) {
      return '<div class="hstat"><b>' + s.n + '</b><span>' + s.l + '</span></div>';
    }).join('');
  }

  function refreshHero() {
    var el = document.getElementById('heroStats');
    if (el) el.innerHTML = heroStats();
  }

  global.Dashboard = { render: render, refreshHero: refreshHero, totals: totals };
})(window);

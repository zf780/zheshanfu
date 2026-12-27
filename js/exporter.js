/* ============================================================
   赭山府 · 导出中心
   全部导出能力零依赖：手写 ZIP 打包器 + Canvas 出图 + 打印方案书。
   格式：PNG / JPG / CSV / JSON / ZIP / PDF（打印）
   ============================================================ */
(function (global) {
  'use strict';
  var esc = UI.esc;

  /* ---------------- 手写 ZIP（store 模式，无压缩） ---------------- */
  var CRC_TABLE = null;
  function crcTable() {
    if (CRC_TABLE) return CRC_TABLE;
    CRC_TABLE = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      CRC_TABLE[n] = c >>> 0;
    }
    return CRC_TABLE;
  }
  function crc32(buf) {
    var t = crcTable(), c = 0xFFFFFFFF;
    for (var i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function utf8(str) { return new TextEncoder().encode(str); }

  function dosTime(d) {
    return ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
  }
  function dosDate(d) {
    return (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  }

  /* files: [{name, data: Uint8Array}] */
  function makeZip(files) {
    var now = new Date();
    var time = dosTime(now), date = dosDate(now);
    var chunks = [], central = [], offset = 0;

    files.forEach(function (f) {
      var nameBytes = utf8(f.name);
      var data = f.data;
      var crc = crc32(data);

      var lh = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);       // version needed
      dv.setUint16(6, 0x0800, true);   // UTF-8 flag
      dv.setUint16(8, 0, true);        // method: store
      dv.setUint16(10, time, true);
      dv.setUint16(12, date, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      var ch = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, time, true);
      cv.setUint16(14, date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      chunks.push(lh, data);
      central.push(ch);
      offset += lh.length + data.length;
    });

    var centralSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    var total = offset + centralSize + end.length;
    var out = new Uint8Array(total);
    var pos = 0;
    chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
    central.forEach(function (c) { out.set(c, pos); pos += c.length; });
    out.set(end, pos);
    return new Blob([out], { type: 'application/zip' });
  }

  function bytesOf(str) { return utf8(str); }

  /* ---------------- 单个户型出图（PNG） ---------------- */
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }

  /* ---------------- 图纸标注绘制（导出时用） ---------------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawAnnotations(ctx, card, mediaId, x, y, w, h) {
    var g = (card.annotations || []).filter(function (a) { return a.mediaId === mediaId; })[0];
    if (!g || !g.items.length) return;
    g.items.forEach(function (it) {
      var px = x + it.x * w, py = y + it.y * h;
      var label = (it.label || '未命名') + (it.area ? ' ' + it.area + '㎡' : '');
      ctx.font = '600 17px "Noto Sans SC", sans-serif';
      var tw = ctx.measureText(label).width + 20;
      var bx = Math.min(Math.max(px - tw / 2, x + 2), x + w - tw - 2);
      var by = Math.max(py - 36, y + 4);
      ctx.fillStyle = 'rgba(20,16,14,.88)';
      ctx.strokeStyle = 'rgba(240,201,122,.85)';
      ctx.lineWidth = 1.4;
      roundRect(ctx, bx, by, tw, 27, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F0E7DA';
      ctx.textAlign = 'center';
      ctx.fillText(label, bx + tw / 2, by + 18);
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#C75B2B'; ctx.fill();
      ctx.strokeStyle = 'rgba(240,201,122,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    });
  }

  function planPNG(c) {
    var ids = (c.images || []).slice(0, 4);
    if (!ids.length) { UI.toast('这个户型还没有图纸，先上传一张', 'err'); return; }
    Promise.all(ids.map(function (id) { return Store.mediaURL(id).then(function (u) { return u ? loadImg(u) : null; }); }))
      .then(function (imgs) {
        imgs = imgs.filter(Boolean);
        var W = 1600, pad = 60, gap = 24;
        var imgH = 900;
        var H = pad + 150 + imgH * Math.ceil(imgs.length / 2) + gap * (Math.ceil(imgs.length / 2) - 1) + 160;
        var cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');

        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#1B1210'); bg.addColorStop(1, '#2A201A');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // 顶部脊线
        ctx.strokeStyle = '#C75B2B'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pad, 150);
        ctx.lineTo(pad + 90, 96); ctx.lineTo(pad + 160, 132); ctx.lineTo(pad + 250, 62);
        ctx.lineTo(pad + 330, 118); ctx.lineTo(pad + 430, 70); ctx.lineTo(W - pad, 130);
        ctx.stroke();

        ctx.fillStyle = '#F0C97A';
        ctx.font = '600 54px "Noto Serif SC", serif';
        ctx.textAlign = 'left';
        ctx.fillText(c.name || '户型', pad, 70);
        ctx.fillStyle = '#A4917E';
        ctx.font = '20px "Noto Sans SC", sans-serif';
        ctx.fillText([c.layout, c.area ? c.area + ' ㎡' : '', c.orientation ? c.orientation + '向' : '', c.floor]
          .filter(Boolean).join('   ·   '), pad, 112);

        var cellW = (W - pad * 2 - gap) / 2;
        imgs.forEach(function (im, i) {
          var col = i % 2, row = Math.floor(i / 2);
          var x = pad + col * (cellW + gap);
          var y = 180 + row * (imgH + gap);
          var ratio = Math.min(cellW / im.width, imgH / im.height);
          var dw = im.width * ratio, dh = im.height * ratio;
          var dx = x + (cellW - dw) / 2, dy = y + (imgH - dh) / 2;
          ctx.fillStyle = '#241B16';
          ctx.fillRect(x, y, cellW, imgH);
          ctx.drawImage(im, dx, dy, dw, dh);
          drawAnnotations(ctx, c, ids[i], dx, dy, dw, dh);
          ctx.strokeStyle = 'rgba(199,91,43,.5)'; ctx.lineWidth = 1;
          ctx.strokeRect(x + .5, y + .5, cellW - 1, imgH - 1);
        });

        // 底部信息条
        var by = 180 + Math.ceil(imgs.length / 2) * (imgH + gap) + 10;
        ctx.strokeStyle = 'rgba(240,201,122,.25)';
        ctx.beginPath(); ctx.moveTo(pad, by); ctx.lineTo(W - pad, by); ctx.stroke();
        ctx.fillStyle = '#F0C97A';
        ctx.font = '30px "Barlow Condensed", sans-serif';
        ctx.fillText('总价 ' + UI.money(c.price) + (c.area ? '    单价 ' + Math.round(c.price / c.area) + ' 元/㎡' : ''), pad, by + 52);
        ctx.fillStyle = '#A4917E';
        ctx.font = '18px "Noto Sans SC", sans-serif';
        ctx.fillText('赭山府 · 家庭设计所', pad, by + 92);
        ctx.textAlign = 'right';
        ctx.fillText(c.notes || '', W - pad, by + 92);

        cv.toBlob(function (blob) {
          UI.download((c.name || '户型') + '.png', blob, 'image/png');
          UI.toast('户型图纸 PNG 已导出', 'ok');
        }, 'image/png');
      });
  }

  /* ---------------- 车位平面图出图（高清 PNG） ---------------- */
  function parkingPlanPNG(z) {
    var cv = document.createElement('canvas');
    Parking.drawPlan(cv, z, { width: 1400, dpr: 2, maxH: 760 });
    cv.toBlob(function (blob) {
      UI.download((z.name || '车位') + '-平面图.png', blob, 'image/png');
      UI.toast('车位平面图 PNG 已导出', 'ok');
    }, 'image/png');
  }

  /* ---------------- 家具图片包 ---------------- */
  function furnitureImagesZip() {
    var files = [];
    var jobs = [];
    Furniture.groups().forEach(function (g) {
      g.cats.forEach(function (c) {
        c.items.forEach(function (it) {
          (it.images || []).forEach(function (id) {
            jobs.push(Store.getMedia(id).then(function (rec) {
              if (!rec) return;
              var safe = (g.name + '-' + c.name + '-' + it.name).replace(/[\\/:*?"<>|]/g, '');
              files.push({ name: '家具图片/' + safe + '-' + rec.name, data: null, blob: rec.blob, id: id });
            }));
          });
        });
      });
    });
    Promise.all(jobs).then(function () {
      if (!files.length) { UI.toast('还没有上传任何家具照片', 'err'); return; }
      return Promise.all(files.map(function (f) {
        return f.blob.arrayBuffer().then(function (ab) {
          f.data = new Uint8Array(ab);
          delete f.blob;
        });
      })).then(function () {
        UI.download('赭山府-家具图片包.zip', makeZip(files), 'application/zip');
        UI.toast('家具图片包已导出（' + files.length + ' 张）', 'ok');
      });
    });
  }

  /* ---------------- 整个项目打包 ---------------- */
  function exportProjectZip() {
    UI.toast('正在打包…');
    var files = [];
    var s = Store.state;
    var project = JSON.parse(JSON.stringify(s));
    // 清掉临时字段
    project.floorplans.forEach(function (c) { delete c._kv; });
    project.furniture.forEach(function (g) { g.cats.forEach(function (c) { c.items.forEach(function (i) { delete i._kv; }); }); });

    files.push({ name: '项目数据.json', data: bytesOf(JSON.stringify(project, null, 2)) });
    files.push({ name: '说明.txt', data: bytesOf(readmeText()) });

    // CSV
    files.push({ name: 'CSV/户型汇总.csv', data: bytesOf(planCSV()) });
    files.push({ name: 'CSV/家具清单.csv', data: bytesOf(fuCSV()) });
    files.push({ name: 'CSV/车位清单.csv', data: bytesOf(pkCSV()) });

    // 媒体
    var mediaIds = collectMediaIds();
    var jobs = mediaIds.map(function (id) {
      return Store.getMedia(id).then(function (rec) {
        if (!rec) return null;
        var ext = (rec.name.split('.').pop() || 'bin').toLowerCase();
        return rec.blob.arrayBuffer().then(function (ab) {
          return { name: '图片/' + rec.name.replace(/[\\/:*?"<>|]/g, '_'), data: new Uint8Array(ab) };
        });
      });
    });
    Promise.all(jobs).then(function (res) {
      res.filter(Boolean).forEach(function (f) { files.push(f); });
      UI.download('赭山府-完整项目包.zip', makeZip(files), 'application/zip');
      UI.toast('项目包已导出（' + files.length + ' 个文件）', 'ok');
    });
  }

  function collectMediaIds() {
    var ids = [];
    Store.state.floorplans.forEach(function (c) { (c.images || []).forEach(function (i) { ids.push(i); }); });
    Store.state.furniture.forEach(function (g) {
      g.cats.forEach(function (c) { c.items.forEach(function (i) { (i.images || []).forEach(function (x) { ids.push(x); }); }); });
    });
    Store.state.parking.forEach(function (z) { z.spots.forEach(function (sp) { (sp.images || []).forEach(function (x) { ids.push(x); }); }); });
    return ids;
  }

  function planCSV() {
    var cs = Store.state.floorplans;
    return UI.toCSV(['户型名称', '户型结构', '面积(㎡)', '总价(元)', '单价(元/㎡)', '朝向', '楼层', '标签', '图纸数', '设计说明'],
      cs.map(function (c) {
        return [c.name, c.layout, c.area, c.price, c.area > 0 ? Math.round(c.price / c.area) : 0, c.orientation, c.floor, (c.tags || []).join(' '), (c.images || []).length, c.notes];
      }));
  }
  function fuCSV() {
    var rows = [];
    Furniture.allItems().forEach(function (x) {
      rows.push([x.g.name, x.c.name, x.i.name, x.i.brand, x.i.spec, x.i.color, x.i.price, x.i.qty, Furniture.itemTotal(x.i), x.i.note]);
    });
    return UI.toCSV(['空间', '品类', '名称', '品牌', '规格', '颜色', '单价(元)', '数量', '小计(元)', '备注'], rows);
  }
  function pkCSV() {
    var rows = [];
    Store.state.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        var lbl = sp.status === 'sold' ? '已售' : sp.status === 'rent' ? '已租' : '空闲';
        rows.push([z.name, sp.no, sp.type, lbl, sp.width, sp.length, sp.price, sp.rent, sp.note]);
      });
    });
    return UI.toCSV(['车库分区', '车位编号', '类型', '状态', '宽(m)', '长(m)', '售价(元)', '月租(元)', '备注'], rows);
  }

  function readmeText() {
    var s = Store.state;
    return [
      '赭山府 · 家庭设计所 —— 项目导出包',
      '',
      '项目：' + s.meta.project + '　客户：' + s.meta.client,
      '导出时间：' + new Date().toLocaleString('zh-CN'),
      '',
      '目录说明：',
      '  项目数据.json   全部结构化数据（含自定义字段），可在赭山府里导入恢复',
      '  CSV/            户型、家具、车位三份清单，可直接丢进 Excel',
      '  图片/           户型图、家具照片、车位照片原图',
      '',
      '户型方案：' + s.floorplans.length + ' 个',
      '家具条目：' + Furniture.allItems().length + ' 条',
      '车位数量：' + s.parking.reduce(function (a, z) { return a + z.spots.length; }, 0) + ' 个',
      '',
      '—— 赭山府'
    ].join('\r\n');
  }

  /* ---------------- 打印方案书（PDF） ---------------- */
  function printSheet() { printSheetFull(); }


  /* ---------------- 方案书用的图片素材 ---------------- */
  function planImages() {
    return Promise.all(Store.state.floorplans.map(function (c) {
      if (!c.images || !c.images.length) return Promise.resolve(null);
      var id = c.images[0];
      return Store.mediaURL(id)
        .then(function (u) { return u ? loadImg(u) : null; })
        .then(function (im) {
          if (!im) return null;
          var ratio = Math.min(1200 / im.width, 900 / im.height);
          var w = Math.round(im.width * ratio), h = Math.round(im.height * ratio);
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#241B16'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(im, 0, 0, w, h);
          drawAnnotations(ctx, c, id, 0, 0, w, h);
          return { name: c.name, url: cv.toDataURL('image/png') };
        });
    }));
  }

  function parkingImages() {
    return Promise.all(Store.state.parking.map(function (z) {
      var cv = document.createElement('canvas');
      Parking.drawPlan(cv, z, { width: 1200, dpr: 1, maxH: 420 });
      return { name: z.name, url: cv.toDataURL('image/png') };
    }));
  }

  /* 方案书（含图纸与平面图） */
  function printSheetFull() {
    var s = Store.state;
    UI.toast('正在生成方案书…');
    Promise.all([planImages(), parkingImages()]).then(function (res) {
      var planImgs = res[0].filter(Boolean);
      var parkImgs = res[1].filter(Boolean);
      var host = document.getElementById('printSheet');
      var html = buildSheetHTML(s, planImgs, parkImgs);
      host.innerHTML = html;
      setTimeout(function () { window.print(); }, 220);
    });
  }

  function buildSheetHTML(s, planImgs, parkImgs) {
    var planTotal = s.floorplans.reduce(function (a, c) { return a + (c.price || 0); }, 0);
    var fuTotal = Furniture.groups().reduce(function (a, g) { return a + Furniture.groupTotal(g); }, 0);
    var spotSale = 0, rentSum = 0;
    s.parking.forEach(function (z) {
      z.spots.forEach(function (sp) {
        if (sp.status === 'sold') spotSale += Number(sp.price) || 0;
        if (sp.status === 'rent') rentSum += Number(sp.rent) || 0;
      });
    });

    var html = '<div class="ps-page">' +
      '<h1 class="ps-title">赭山府</h1>' +
      '<p class="ps-sub">' + esc(s.meta.project) + '　·　' + esc(s.meta.client) + '　·　' + new Date().toLocaleDateString('zh-CN') + '</p>' +
      '<div class="ps-two"><div>' +
      '<div class="ps-h">户型一览</div>' +
      '<table class="ps-table"><tr><th>户型</th><th>结构</th><th>面积</th><th>总价</th><th>单价</th></tr>' +
      s.floorplans.map(function (c) {
        return '<tr><td>' + esc(c.name) + '</td><td>' + esc(c.layout || '-') + '</td><td>' + c.area + '㎡</td><td>' +
          UI.money(c.price) + '</td><td>' + (c.area > 0 ? Math.round(c.price / c.area) : 0) + '</td></tr>';
      }).join('') + '</table></div>' +
      '<div><div class="ps-h">核价汇总</div>' +
      '<table class="ps-table">' +
      '<tr><th>户型总价</th><td>' + UI.money(planTotal) + '</td></tr>' +
      '<tr><th>家具合计</th><td>' + UI.money(fuTotal) + '</td></tr>' +
      '<tr><th>车位售价</th><td>' + UI.money(spotSale) + '</td></tr>' +
      '<tr><th>车位月租</th><td>' + UI.money(rentSum) + '</td></tr>' +
      '<tr><th>项目总价</th><td><b>' + UI.money(planTotal + fuTotal + spotSale) + '</b></td></tr>' +
      '</table></div></div></div>';

    // 户型图纸页
    planImgs.forEach(function (p) {
      html += '<div class="ps-page"><div class="ps-h">' + esc(p.name) + ' · 户型图纸</div>' +
        '<img class="ps-img" src="' + p.url + '" alt=""></div>';
    });

    // 家具
    html += '<div class="ps-page"><div class="ps-h">家具清单</div><table class="ps-table">' +
      '<tr><th>空间</th><th>品类</th><th>名称</th><th>品牌</th><th>规格</th><th>单价</th><th>数量</th><th>小计</th></tr>' +
      Furniture.allItems().map(function (x) {
        return '<tr><td>' + esc(x.g.name) + '</td><td>' + esc(x.c.name) + '</td><td>' + esc(x.i.name) + '</td><td>' +
          esc(x.i.brand || '-') + '</td><td>' + esc(x.i.spec || '-') + '</td><td>' + UI.money(x.i.price) + '</td><td>' +
          x.i.qty + '</td><td>' + UI.money(Furniture.itemTotal(x.i)) + '</td></tr>';
      }).join('') + '</table></div>';

    // 车位清单
    html += '<div class="ps-page"><div class="ps-h">车位清单</div><table class="ps-table">' +
      '<tr><th>分区</th><th>编号</th><th>类型</th><th>状态</th><th>尺寸</th><th>价格</th></tr>' +
      s.parking.reduce(function (acc, z) {
        return acc.concat(z.spots.map(function (sp) {
          var lbl = sp.status === 'sold' ? '已售' : sp.status === 'rent' ? '已租' : '空闲';
          return '<tr><td>' + esc(z.name) + '</td><td>' + esc(sp.no) + '</td><td>' + esc(sp.type || '-') + '</td><td>' + lbl +
            '</td><td>' + (sp.width || '-') + '×' + (sp.length || '-') + 'm</td><td>' +
            (sp.status === 'rent' ? '月租 ' + UI.money(sp.rent) : UI.money(sp.price)) + '</td></tr>';
        }));
      }, []).join('') + '</table></div>';

    // 车位平面图
    parkImgs.forEach(function (p) {
      html += '<div class="ps-page"><div class="ps-h">' + esc(p.name) + ' · 车位平面图</div>' +
        '<img class="ps-img" src="' + p.url + '" alt=""></div>';
    });

    return html;
  }

  /* ---------------- 导入项目 JSON ---------------- */
  function importProject() {
    UI.pickFiles('application/json,.json', false).then(function (files) {
      if (!files.length) return;
      var f = files[0];
      f.text().then(function (txt) {
        try {
          var data = JSON.parse(txt);
          if (!data.floorplans || !data.furniture || !data.parking) throw new Error('结构不符');
          UI.confirmBox({
            title: '导入项目', message: '用「' + f.name + '」覆盖当前项目？',
            detail: '当前浏览器里的数据会被替换，建议先导出备份。', confirmLabel: '导入并覆盖', danger: true
          }).then(function (ok) {
            if (!ok) return;
            Store.state.meta = data.meta || Store.state.meta;
            Store.state.floorplans = data.floorplans;
            Store.state.furniture = data.furniture;
            Store.state.parking = data.parking;
            Store.save().then(function () {
              UI.toast('导入完成，正在刷新…', 'ok');
              setTimeout(function () { location.reload(); }, 700);
            });
          });
        } catch (err) {
          UI.toast('这个文件读不出来：' + err.message, 'err');
        }
      });
    });
  }

  global.Exporter = {
    makeZip: makeZip, planPNG: planPNG, parkingPlanPNG: parkingPlanPNG,
    furnitureImagesZip: furnitureImagesZip, exportProjectZip: exportProjectZip,
    printSheet: printSheet, importProject: importProject
  };
})(window);

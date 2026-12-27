/* ============================================================
   赭山府 · 手绘图表（Canvas）
   山脊图：把数值画成一座座小山，赭山府的本命图形。
   ============================================================ */
(function (global) {
  'use strict';

  function prep(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth || 600;
    var h = canvas.clientHeight || parseInt(canvas.getAttribute('height'), 10) || 220;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#C75B2B';
  }

  /* 山脊图：data = [{label, value, color}] */
  function ridge(canvas, data, opt) {
    opt = opt || {};
    var g = prep(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var padL = 44, padB = 34, padT = 16, padR = 12;
    var base = h - padB, top = padT;
    var max = Math.max.apply(null, data.map(function (d) { return d.value || 0; }).concat([1]));
    var n = data.length || 1;
    var step = (w - padL - padR) / n;
    var barW = Math.min(step * 0.56, 96);

    // 网格
    ctx.strokeStyle = css('--line-soft');
    ctx.lineWidth = 1;
    for (var gI = 0; gI <= 3; gI++) {
      var y = base - (base - top) * (gI / 3);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    }

    data.forEach(function (d, i) {
      var v = (d.value || 0) / max;
      var peakY = base - (base - top) * v;
      var cx = padL + step * i + step / 2;
      var x0 = cx - barW / 2;
      var color = d.color || css('--ochre');

      // 山体：梯形山脊
      ctx.beginPath();
      ctx.moveTo(x0, base);
      ctx.lineTo(x0 + barW * 0.16, peakY + (base - peakY) * 0.18);
      ctx.lineTo(cx - barW * 0.16, peakY);
      ctx.lineTo(x0 + barW * 0.84, peakY + (base - peakY) * 0.18);
      ctx.lineTo(x0 + barW, base);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, peakY, 0, base);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(199,91,43,.12)');
      ctx.fillStyle = grad;
      ctx.fill();

      // 山脊线
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0 + barW * 0.16, peakY + (base - peakY) * 0.18);
      ctx.lineTo(cx - barW * 0.16, peakY);
      ctx.lineTo(x0 + barW * 0.84, peakY + (base - peakY) * 0.18);
      ctx.stroke();

      // 数值
      ctx.fillStyle = css('--sand');
      ctx.font = '600 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opt.fmt ? opt.fmt(d.value) : d.value, cx, peakY - 8);

      // 标签
      ctx.fillStyle = css('--muted');
      ctx.font = '11px "Noto Sans SC", sans-serif';
      ctx.fillText(d.label, cx, base + 18);
      if (d.sub) {
        ctx.fillStyle = css('--muted');
        ctx.font = '10px "Barlow Condensed", sans-serif';
        ctx.fillText(d.sub, cx, base + 31);
      }
    });

    // 地平线
    ctx.strokeStyle = css('--ochre');
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padL, base); ctx.lineTo(w - padR, base); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /* 环形图：data = [{label, value, color}] */
  function donut(canvas, data, opt) {
    opt = opt || {};
    var g = prep(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var total = data.reduce(function (a, b) { return a + (b.value || 0); }, 0);
    var cx = w * 0.34, cy = h / 2, R = Math.min(h * 0.38, w * 0.26), r = R * 0.62;
    if (!total) {
      ctx.fillStyle = css('--muted');
      ctx.font = '12px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据', cx, cy);
    } else {
      var a0 = -Math.PI / 2;
      data.forEach(function (d) {
        var a1 = a0 + (d.value || 0) / total * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, a0, a1);
        ctx.arc(cx, cy, r, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = d.color || css('--ochre');
        ctx.fill();
        a0 = a1;
      });
      ctx.fillStyle = css('--sand');
      ctx.font = '600 20px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opt.center || '', cx, cy + 3);
      ctx.fillStyle = css('--muted');
      ctx.font = '10px "Noto Sans SC", sans-serif';
      ctx.fillText(opt.centerSub || '', cx, cy + 20);
    }
    // 图例
    var lx = w * 0.66, ly = cy - data.length * 11 + 4;
    data.forEach(function (d, i) {
      var y = ly + i * 22;
      ctx.fillStyle = d.color || css('--ochre');
      ctx.fillRect(lx, y - 8, 10, 10);
      ctx.fillStyle = css('--bone');
      ctx.font = '11.5px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(d.label, lx + 17, y + 1);
      ctx.fillStyle = css('--muted');
      ctx.font = '11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(opt.fmt ? opt.fmt(d.value) : d.value, w - 6, y + 1);
    });
  }

  /* 横向条：data = [{label, value, color}] */
  function bars(canvas, data, opt) {
    opt = opt || {};
    var g = prep(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var padL = 92, padR = 54, top = 8, rowH = 26;
    var max = Math.max.apply(null, data.map(function (d) { return d.value || 0; }).concat([1]));
    data.forEach(function (d, i) {
      var y = top + i * rowH;
      ctx.fillStyle = css('--muted');
      ctx.font = '11.5px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(d.label, padL - 8, y + 14);
      ctx.fillStyle = 'rgba(240,201,122,.08)';
      ctx.fillRect(padL, y + 3, w - padL - padR, 13);
      ctx.fillStyle = d.color || css('--ochre');
      ctx.fillRect(padL, y + 3, (w - padL - padR) * (d.value / max), 13);
      ctx.fillStyle = css('--sand');
      ctx.font = '600 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(opt.fmt ? opt.fmt(d.value) : d.value, w - padR + 6, y + 14);
    });
  }

  global.Charts = { ridge: ridge, donut: donut, bars: bars };
})(window);

/* A rotating silver sphere of events; a few gold events pulse and link up. */
(function () {
  'use strict';
  window.addEventListener('DOMContentLoaded', function () {
    var cv = document.getElementById('globe'); if (!cv) return;
    var ctx = cv.getContext('2d'), W = 0, dpr = 1, N = 520, pts = [], hot = [], t = 0;
    for (var i = 0; i < N; i++) {          // Fibonacci sphere
      var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    for (i = 0; i < 9; i++) hot.push({ i: Math.floor(Math.random() * N), p: Math.random() * 6.28 });
    function size() {
      var r = cv.getBoundingClientRect(); W = r.width; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * dpr; cv.height = W * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function proj(p, a) {
      var ca = Math.cos(a), sa = Math.sin(a), tl = 0.38, ct = Math.cos(tl), sn = Math.sin(tl);
      var x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, y = p[1];
      var y2 = y * ct - z * sn, z2 = y * sn + z * ct, R = W * 0.4;
      return { x: W / 2 + x * R, y: W / 2 + y2 * R, z: z2 };
    }
    function draw() {
      ctx.clearRect(0, 0, W, W);
      var a = t * 0.18, g = ctx.createRadialGradient(W * 0.42, W * 0.38, 0, W / 2, W / 2, W * 0.42);
      g.addColorStop(0, 'rgba(160,180,210,.10)'); g.addColorStop(1, 'rgba(160,180,210,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, W / 2, W * 0.42, 0, 6.283); ctx.fill();
      for (var i = 0; i < N; i++) {
        var q = proj(pts[i], a), d = (q.z + 1) / 2;
        ctx.fillStyle = 'rgba(' + Math.round(150 + 100 * d) + ',' + Math.round(165 + 85 * d) + ',' + Math.round(190 + 65 * d) + ',' + (0.12 + 0.75 * d) + ')';
        ctx.fillRect(q.x, q.y, 0.6 + 1.4 * d, 0.6 + 1.4 * d);
      }
      var hp = hot.map(function (h) { return proj(pts[h.i], a); });
      ctx.lineWidth = 1;
      for (i = 0; i < hp.length; i++) for (var j = i + 1; j < hp.length; j++) {
        var A = hp[i], B = hp[j], dd = Math.hypot(A.x - B.x, A.y - B.y);
        if (dd < W * 0.32 && A.z > -0.1 && B.z > -0.1) {
          ctx.strokeStyle = 'rgba(245,181,68,' + (0.35 * (1 - dd / (W * 0.32))) + ')';
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        }
      }
      hp.forEach(function (q, k) {
        if (q.z < -0.2) return;
        var s = 0.6 + 0.4 * Math.sin(t * 2 + hot[k].p), d = (q.z + 1) / 2, rr = (8 + 10 * s) * d;
        var gg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
        gg.addColorStop(0, 'rgba(255,214,140,' + 0.9 * d + ')'); gg.addColorStop(1, 'rgba(245,181,68,0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#fff7e0'; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8 * d + 0.6, 0, 6.283); ctx.fill();
      });
    }
    size(); window.addEventListener('resize', function () { size(); draw(); });
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(); return; }
    var run = true, last = 0;
    function frame(ts) { if (!run) return; t += last ? Math.min((ts - last) / 1000, 0.05) : 0; last = ts; draw(); requestAnimationFrame(frame); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !run) { run = true; last = 0; requestAnimationFrame(frame); } else if (!v) run = false; }).observe(cv);
    requestAnimationFrame(frame);
  });
})();

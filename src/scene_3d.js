(function (global) {
  'use strict';

  function makeLabelTexture(text, subText, accentColor, isPower) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = isPower ? '#2c3440' : '#323a46';
    ctx.fillRect(0, 0, 128, 128);

    // 柔和外圈
    ctx.strokeStyle = accentColor || 'rgba(255,255,255,0.28)';
    ctx.lineWidth = isPower ? 8 : 6;
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-Math.PI / 2);
    ctx.translate(-64, -64);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isPower) {
      // 电源符号
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(64, 66, 20, -Math.PI * 0.3, Math.PI * 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(64, 40);
      ctx.lineTo(64, 62);
      ctx.stroke();
    } else {
      ctx.font = 'bold 30px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(text, 64, subText ? 54 : 64);
      if (subText) {
        ctx.fillStyle = accentColor || '#94a3b8';
        ctx.font = 'bold 18px Consolas, monospace';
        ctx.fillText(subText, 64, 86);
      }
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makePowerPillTexture() {
    const w = 128, h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(0, 0, w, h);

    // 柔和竖向胶囊绿色内描边
    const pad = 10;
    const r = (w - pad * 2) / 2;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, pad + r, r, Math.PI, 0, false);
    ctx.lineTo(w - pad, h - pad - r);
    ctx.arc(w / 2, h - pad - r, r, 0, Math.PI, false);
    ctx.closePath();
    ctx.stroke();

    // 居中正立白色电源符号
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 + 4, 24, -Math.PI * 0.3, Math.PI * 1.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - 26);
    ctx.lineTo(w / 2, h / 2 - 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeMaskOuterTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    // 实物哑光珍珠白/暖象牙白外壳
    const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
    grad.addColorStop(0, '#f2f1ed');
    grad.addColorStop(0.5, '#eae9e4');
    grad.addColorStop(1, '#e1e0da');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // 保持纯净光滑液态硅胶表面，无颗粒噪点

    // 左下颌边缘低饱和香槟灰印字（还原实物左下角弧形字标）
    ctx.save();
    ctx.translate(226, 868);
    ctx.rotate(0.76);
    ctx.fillStyle = 'rgba(118, 106, 98, 0.65)';
    ctx.font = '600 17px "Segoe UI", sans-serif';
    ctx.fillText('D R E A M', 0, 0);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makePcbTexture() {
    // 1:1 参照实物黑油沉金 PCB（DLM2601-M-V0.3）：上端圆屏/L6/U5、中段 7 颗微动开关、下端 U6/L9 电源区与丝印
    const w = 512, h = 1024;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // 哑光黑阻焊底色
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, w, h);

    // 隐约深色覆铜走线纹理
    ctx.strokeStyle = 'rgba(42, 50, 62, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(76 + i * 44, 150);
      ctx.lineTo(76 + i * 44, 880);
      ctx.stroke();
    }

    // 外圈双层白色丝印边框（贴合实物板框轮廓）
    ctx.strokeStyle = 'rgba(235, 240, 248, 0.78)';
    ctx.lineWidth = 3;
    const drawRounded = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.stroke();
    };
    drawRounded(24, 24, w - 48, h - 48, 128);
    ctx.strokeStyle = 'rgba(220, 228, 240, 0.35)';
    ctx.lineWidth = 1.5;
    drawRounded(42, 52, w - 84, h - 104, 110);

    // 四角螺丝/定位孔（金环+暗孔）
    const drawHole = (x, y, r) => {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#07090c';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    [[74, 118], [438, 118], [74, 906], [438, 906], [256, 294]].forEach(([hx, hy]) => drawHole(hx, hy, 9));

    // 顶部面罩 USB 椭圆焊盘
    ctx.fillStyle = '#cfa85c';
    ctx.fillRect(118, 42, 26, 14);
    ctx.fillRect(368, 42, 26, 14);

    // 顶部 0.71 寸圆屏背面定位圆 + 琥珀色 FPC 排线
    ctx.fillStyle = '#0c0e12';
    ctx.beginPath(); ctx.arc(256, 182, 108, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 琥珀金 FPC 排线
    ctx.fillStyle = '#b45309';
    ctx.fillRect(284, 272, 46, 36);
    ctx.fillStyle = '#f59e0b';
    for (let i = 0; i < 6; i++) ctx.fillRect(290 + i * 6, 276, 3, 28);

    // 上部电源升压区（左侧 U5、灰方块电感 L6、D4/C16/C17/R29 + 4 颗银色测试点）
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(62, 296, 42, 48); // U5
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(54, 302 + i * 11, 8, 5);
      ctx.fillRect(104, 302 + i * 11, 8, 5);
    }
    ctx.fillStyle = '#8b939e';
    ctx.fillRect(62, 356, 44, 44); // L6 屏蔽电感
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(62, 356, 44, 44);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('3R3', 84, 382);
    // 4 颗烧录/测试银点
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(128 + i * 18, 410, 6, 0, Math.PI * 2); ctx.fill();
    }

    // 中部 7 颗 SMD 轻触微动开关（精确对齐 3D 外壳 7 颗物理按键坐标）
    const drawSwitch = (cx, cy, label, labelDx, labelDy) => {
      ctx.fillStyle = '#cfd6df';
      ctx.fillRect(cx - 22, cy - 22, 44, 44);
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 17, cy - 17, 34, 34);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 27, cy - 16, 6, 8); ctx.fillRect(cx + 21, cy - 16, 6, 8);
      ctx.fillRect(cx - 27, cy + 8, 6, 8);  ctx.fillRect(cx + 21, cy + 8, 6, 8);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 14px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx + labelDx, cy + labelDy);
    };
    drawSwitch(138, 442, 'S6', -38, 4);
    drawSwitch(374, 442, 'S4', 38, 4);
    drawSwitch(256, 514, 'S1', 0, -34);
    drawSwitch(138, 594, 'S5', -38, 4);
    drawSwitch(374, 594, 'S7', 38, 4);
    drawSwitch(138, 746, 'S2', -38, 4);
    drawSwitch(374, 746, 'S3', 38, 4);

    // S1 两侧 LED1 / LED2 丝印与贴片 LED
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(202, 506, 14, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(205, 509, 8, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText('LED1', 180, 518);
    ctx.fillText('LED2', 316, 518);

    // 下部充电与管理区（右侧 U6、灰方块电感 L9、D5、Q1/Q2/Q3 与周边阻容）
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(386, 796, 46, 52); // U6
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(378, 802 + i * 12, 8, 5);
      ctx.fillRect(432, 802 + i * 12, 8, 5);
    }
    ctx.fillStyle = '#8b939e';
    ctx.fillRect(384, 860, 48, 48); // L9 屏蔽电感
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(384, 860, 48, 48);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px Consolas, monospace';
    ctx.fillText('3R3', 408, 888);

    // 若干 SMD 阻容阵列增强细节
    ctx.fillStyle = '#92400e';
    [[344, 792], [344, 806], [344, 820], [344, 834], [116, 304], [116, 318], [268, 840], [292, 856]].forEach(([rx, ry]) => {
      ctx.fillRect(rx, ry, 14, 7);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx, ry, 3, 7); ctx.fillRect(rx + 11, ry, 3, 7);
      ctx.fillStyle = '#92400e';
    });

    // 左侧纵排主板型号丝印 DLM2601-M-V0.3（对应图一白字）
    ctx.save();
    ctx.translate(46, 610);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DLM2601-M-V0.3', 0, 0);
    ctx.restore();

    // 底部批次号丝印 + 电池焊盘
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.font = 'bold 13px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('732399K261202Y11202', 256, 940);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(216, 964, 24, 16);
    ctx.fillRect(272, 964, 24, 16);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function makeBatteryPackTexture() {
    // 1:1 复刻图二蓝色热缩膜双并 18650 电池包（LYS 18650 6000mAh / 3.7V 22.2Wh 202611）
    const w = 512, h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // 亮蓝热缩膜渐变（带双电芯中间微凹高光质感）
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.00, '#0068d8');
    grad.addColorStop(0.22, '#0a90ff');
    grad.addColorStop(0.46, '#0075e8');
    grad.addColorStop(0.50, '#0056b8');
    grad.addColorStop(0.54, '#0075e8');
    grad.addColorStop(0.78, '#0a90ff');
    grad.addColorStop(1.00, '#0068d8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 黑色点阵喷码（纵排贴合竖置电池背面，透视外壳从背面/侧面一眼看清）
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(12, 18, 28, 0.88)';
    ctx.font = 'bold 28px Consolas, "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LYS 18650 6000mAh', 0, -24);
    ctx.fillText('3.7V 22.2Wh 202611', 0, 24);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // 创建双并 18650 热缩膜光滑“双筒连体”截面（比两个孤立圆柱更贴合图二实物）
  function createDual18650Shape(cellR) {
    const s = new THREE.Shape();
    const dx = cellR * 0.96;
    const waistY = cellR * 0.84;
    // 从右侧最外缘逆时针绘制完整闭合轮廓
    s.absarc(dx, 0, cellR, -Math.PI * 0.5, Math.PI * 0.5, false);
    s.quadraticCurveTo(0, waistY, -dx, cellR);
    s.absarc(-dx, 0, cellR, Math.PI * 0.5, Math.PI * 1.5, false);
    s.quadraticCurveTo(0, -waistY, dx, -cellR);
    return s;
  }

  // 全局共边一致细分（同步插值平面法线，无 T 型裂缝，彻底杜绝弯曲后出现黑缝/刀疤）
  function subdivideFlatGeometry(rawGeom, maxEdge) {
    const posAttr = rawGeom.attributes.position;
    const count = posAttr.count;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
      const z = posAttr.getZ(i);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const midZ = (minZ + maxZ) * 0.5;
    const flatZTop = maxZ - 1e-4;
    const flatZBot = minZ + 1e-4;

    // 1. 在平面空间计算面积加权光滑法线：正/背面封盖严格锁为 (0,0,±1)，倒角与侧壁平滑焊接
    const vKey = (x, y, z) => `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
    const normAcc = new Map();
    for (let i = 0; i < count; i += 3) {
      const x0 = posAttr.getX(i), y0 = posAttr.getY(i), z0 = posAttr.getZ(i);
      const x1 = posAttr.getX(i + 1), y1 = posAttr.getY(i + 1), z1 = posAttr.getZ(i + 1);
      const x2 = posAttr.getX(i + 2), y2 = posAttr.getY(i + 2), z2 = posAttr.getZ(i + 2);
      // 叉积直接自带 2×面积权重，杜绝狭长三角拉偏法线
      const ux = x1 - x0, uy = y1 - y0, uz = z1 - z0;
      const vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
      const fnx = uy * vz - uz * vy;
      const fny = uz * vx - ux * vz;
      const fnz = ux * vy - uy * vx;
      const pts = [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]];
      for (let j = 0; j < 3; j++) {
        const p = pts[j];
        if (p[2] >= flatZTop || p[2] <= flatZBot) continue;
        const k = vKey(p[0], p[1], p[2]);
        let a = normAcc.get(k);
        if (!a) { a = [0, 0, 0]; normAcc.set(k, a); }
        a[0] += fnx; a[1] += fny; a[2] += fnz;
      }
    }

    const getFlatNorm = (x, y, z) => {
      if (z >= flatZTop) return [0, 0, 1];
      if (z <= flatZBot) return [0, 0, -1];
      const a = normAcc.get(vKey(x, y, z));
      if (!a) return [0, 0, z >= midZ ? 1 : -1];
      const len = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / len, a[1] / len, a[2] / len];
    };

    // 每个顶点存储 [x, y, z, nx, ny, nz]
    let tris = [];
    for (let i = 0; i < count; i += 3) {
      const p = [];
      for (let j = 0; j < 3; j++) {
        const x = posAttr.getX(i + j), y = posAttr.getY(i + j), z = posAttr.getZ(i + j);
        const n = getFlatNorm(x, y, z);
        p.push([x, y, z, n[0], n[1], n[2]]);
      }
      tris.push(p);
    }

    const maxEdgeSq = maxEdge * maxEdge;
    const eKey = (A, B) => {
      const k1 = vKey(A[0], A[1], A[2]), k2 = vKey(B[0], B[1], B[2]);
      return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
    };
    const midVert = (A, B) => {
      let nx = A[3] + B[3], ny = A[4] + B[4], nz = A[5] + B[5];
      const len = Math.hypot(nx, ny, nz) || 1;
      return [
        (A[0] + B[0]) * 0.5, (A[1] + B[1]) * 0.5, (A[2] + B[2]) * 0.5,
        nx / len, ny / len, nz / len
      ];
    };
    const pushTri = (arr, p0, p1, p2) => arr.push([p0, p1, p2]);
    const splitQuad = (arr, q0, q1, q2, q3) => {
      const d02 = (q0[0] - q2[0]) ** 2 + (q0[1] - q2[1]) ** 2;
      const d13 = (q1[0] - q3[0]) ** 2 + (q1[1] - q3[1]) ** 2;
      if (d02 <= d13) {
        pushTri(arr, q0, q1, q2);
        pushTri(arr, q0, q2, q3);
      } else {
        pushTri(arr, q0, q1, q3);
        pushTri(arr, q1, q2, q3);
      }
    };

    for (let pass = 0; pass < 5; pass++) {
      const splitEdges = new Set();
      for (let t = 0; t < tris.length; t++) {
        const [A, B, C] = tris[t];
        if ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 > maxEdgeSq) splitEdges.add(eKey(A, B));
        if ((C[0] - B[0]) ** 2 + (C[1] - B[1]) ** 2 > maxEdgeSq) splitEdges.add(eKey(B, C));
        if ((A[0] - C[0]) ** 2 + (A[1] - C[1]) ** 2 > maxEdgeSq) splitEdges.add(eKey(C, A));
      }
      if (splitEdges.size === 0) break;

      const next = [];
      for (let t = 0; t < tris.length; t++) {
        const [A, B, C] = tris[t];
        const s01 = splitEdges.has(eKey(A, B));
        const s12 = splitEdges.has(eKey(B, C));
        const s20 = splitEdges.has(eKey(C, A));
        const cnt = (s01 ? 1 : 0) + (s12 ? 1 : 0) + (s20 ? 1 : 0);
        if (cnt === 0) { next.push(tris[t]); continue; }

        const m01 = midVert(A, B);
        const m12 = midVert(B, C);
        const m20 = midVert(C, A);

        if (cnt === 3) {
          pushTri(next, A, m01, m20);
          pushTri(next, m01, B, m12);
          pushTri(next, m20, m12, C);
          pushTri(next, m01, m12, m20);
        } else if (cnt === 1) {
          if (s01) { pushTri(next, A, m01, C); pushTri(next, m01, B, C); }
          else if (s12) { pushTri(next, A, B, m12); pushTri(next, A, m12, C); }
          else { pushTri(next, A, B, m20); pushTri(next, m20, B, C); }
        } else {
          if (s01 && s12) { pushTri(next, m01, B, m12); splitQuad(next, A, m01, m12, C); }
          else if (s12 && s20) { pushTri(next, m12, C, m20); splitQuad(next, B, m12, m20, A); }
          else { pushTri(next, m20, A, m01); splitQuad(next, C, m20, m01, B); }
        }
      }
      tris = next;
    }

    const vertCount = tris.length * 3;
    const outPos = new Float32Array(vertCount * 3);
    const outNorm = new Float32Array(vertCount * 3);
    let idx = 0;
    for (let i = 0; i < tris.length; i++) {
      const tri = tris[i];
      for (let j = 0; j < 3; j++) {
        const v = tri[j];
        outPos[idx] = v[0]; outPos[idx + 1] = v[1]; outPos[idx + 2] = v[2];
        outNorm[idx] = v[3]; outNorm[idx + 1] = v[4]; outNorm[idx + 2] = v[5];
        idx += 3;
      }
    }
    return { flatPos: outPos, flatNorm: outNorm };
  }

  // 解析式平滑圆角硅胶面罩（C∞ 光滑曲面 + 解析正交标架法线，彻底消除三角剖分刀疤/折痕）
  function createSculptedMaskGeometry() {
    function baseSurface(u, v) {
      // 深度环抱全脸：左右太阳穴/脸颊向后包覆 ~85°，贴合真实立体人脸
      const theta = u * 1.48;
      // 使用光滑 Sigmoid 混合上下颌收窄系数（消除 v=0 处二阶曲率突变折痕）
      const upperBlend = 1.0 / (1.0 + Math.exp(-v * 6.5));
      const taper = 0.18 * (1.0 - upperBlend) + 0.05 * upperBlend;
      const rx = 1.56 * (1.0 - taper * v * v);
      const rz = 1.40 * (1.0 - 0.12 * v * v);
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let radOffset = 0;
      // C∞ 光滑高斯鼻梁隆起（消除原分段 sin 边界在鼻梁上下的水平折痕）
      const noseX = Math.exp(-Math.pow(u / 0.19, 2));
      const noseY = Math.exp(-Math.pow((v + 0.06) / 0.21, 2));
      radOffset += 0.22 * noseX * noseY;
      // 额头与苹果肌饱满弧度
      const brow = Math.exp(-Math.pow(u / 0.66, 2)) * Math.exp(-Math.pow((v - 0.58) / 0.27, 2));
      const cheek = Math.exp(-Math.pow((Math.abs(u) - 0.44) / 0.29, 2)) * Math.exp(-Math.pow((v + 0.10) / 0.35, 2));
      radOffset += 0.06 * brow + 0.07 * cheek;

      const x = rx * sinT + radOffset * sinT * 0.5;
      const y = v * 2.10;
      const z = rz * cosT - 0.32 + radOffset * cosT;
      return new THREE.Vector3(x, y, z);
    }

    function surfaceFrame(u, v) {
      // 中心差分计算解析正交标架 (Tu, Tv, N)
      const eps = 0.003;
      const du = baseSurface(u + eps, v).sub(baseSurface(u - eps, v));
      const dv = baseSurface(u, v + eps).sub(baseSurface(u, v - eps));
      const N = new THREE.Vector3().crossVectors(du, dv).normalize();
      const Tu = du.normalize();
      const Tv = new THREE.Vector3().crossVectors(N, Tu).normalize();
      return { Tu, Tv, N };
    }

    function surfaceNormal(u, v) {
      return surfaceFrame(u, v).N;
    }

    function maskPoint(u, v, localZ = 0) {
      const p = baseSurface(u, v);
      if (localZ !== 0) {
        const n = surfaceNormal(u, v);
        p.addScaledVector(n, localZ);
      }
      return p;
    }

    // 1. 构造光滑外轮廓 Shape（顶弧 + 太阳穴宽翼 + 顺滑包裹式 V 形下巴）
    const outerPts = [];
    for (let i = 0; i <= 28; i++) {
      const u = -0.96 + (1.92 * i) / 28;
      const v = 0.94 - 0.19 * u * u;
      outerPts.push(new THREE.Vector2(u, v));
    }
    for (let i = 1; i <= 36; i++) {
      const t = i / 36;
      const v = 0.75 - 1.72 * t;
      let u;
      if (v >= 0.20) {
        u = 0.96 + 0.03 * ((v - 0.20) / 0.55);
      } else {
        const s = Math.max(0, (v + 0.97) / 1.17);
        u = 0.96 * Math.pow(s, 0.58);
      }
      outerPts.push(new THREE.Vector2(u, v));
    }
    for (let i = 35; i >= 1; i--) {
      const t = i / 36;
      const v = 0.75 - 1.72 * t;
      let u;
      if (v >= 0.20) {
        u = 0.96 + 0.03 * ((v - 0.20) / 0.55);
      } else {
        const s = Math.max(0, (v + 0.97) / 1.17);
        u = 0.96 * Math.pow(s, 0.58);
      }
      outerPts.push(new THREE.Vector2(-u, v));
    }
    const shape = new THREE.Shape(outerPts);

    // 2. 洞 1：一体式护目镜蝶形大眼窗（80 点光滑闭合曲线，无首尾重合缺口）
    const eyePath = new THREE.Path();
    const eyeSegs = 80;
    for (let i = 0; i < eyeSegs; i++) {
      const ang = (i / eyeSegs) * Math.PI * 2;
      const u = 0.61 * Math.cos(ang);
      const s = Math.sin(ang);
      const pinch = s >= 0
        ? (1.0 - 0.34 * Math.exp(-Math.pow(u / 0.21, 2)))
        : (1.0 - 0.17 * Math.exp(-Math.pow(u / 0.19, 2)));
      const h = (s >= 0 ? 0.205 : 0.178) * pinch;
      const v = 0.15 + 0.015 * u * u + h * s;
      if (i === 0) eyePath.moveTo(u, v);
      else eyePath.lineTo(u, v);
    }
    eyePath.closePath();
    shape.holes.push(eyePath);

    // 3. 洞 2：微笑月牙唇口（56 点光滑闭合曲线，无首尾重合顶点）
    const mouthPath = new THREE.Path();
    const mSteps = 28;
    for (let i = 0; i <= mSteps; i++) {
      const un = -1 + (2 * i) / mSteps;
      const u = un * 0.275;
      const v = -0.445 + 0.125 * un * un;
      if (i === 0) mouthPath.moveTo(u, v);
      else mouthPath.lineTo(u, v);
    }
    for (let i = mSteps - 1; i >= 1; i--) {
      const un = -1 + (2 * i) / mSteps;
      const u = un * 0.275;
      const v = -0.525 + 0.205 * un * un;
      mouthPath.lineTo(u, v);
    }
    mouthPath.closePath();
    shape.holes.push(mouthPath);

    // 4. 洞 3~18：下巴 1-2-3-4-3-2-1 菱形 16 孔真实穿透圆孔
    const diamondRows = [1, 2, 3, 4, 3, 2, 1];
    diamondRows.forEach((cnt, rIdx) => {
      const vPos = -0.635 - rIdx * 0.038;
      for (let k = 0; k < cnt; k++) {
        const uPos = (k - (cnt - 1) / 2) * 0.045;
        const hole = new THREE.Path();
        hole.absarc(uPos, vPos, 0.014, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
    });

    // 5. 实体硅胶厚度挤出 + 柔和圆角倒角 + 细密共边细分 + 解析法线映射（零刀疤/零折痕）
    const extrudeDepth = 0.052;
    const bevelThickness = 0.020;
    const rawGeom = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: bevelThickness,
      bevelSize: 0.016,
      bevelSegments: 6,
      curveSegments: 40
    });
    const { flatPos, flatNorm } = subdivideFlatGeometry(rawGeom, 0.062);
    rawGeom.dispose();

    const vertCount = flatPos.length / 3;
    const bentPos = new Float32Array(flatPos.length);
    const bentNorm = new Float32Array(flatPos.length);
    const uvs = new Float32Array(vertCount * 2);
    for (let i = 0; i < vertCount; i++) {
      const u = flatPos[i * 3];
      const v = flatPos[i * 3 + 1];
      const lz = flatPos[i * 3 + 2] - extrudeDepth * 0.5;
      const nx0 = flatNorm[i * 3];
      const ny0 = flatNorm[i * 3 + 1];
      const nz0 = flatNorm[i * 3 + 2];

      const baseP = baseSurface(u, v);
      const { Tu, Tv, N } = surfaceFrame(u, v);
      bentPos[i * 3] = baseP.x + N.x * lz;
      bentPos[i * 3 + 1] = baseP.y + N.y * lz;
      bentPos[i * 3 + 2] = baseP.z + N.z * lz;

      // 通过解析正交标架 (Tu, Tv, N) 直接变换平面光滑法线：正/背面严格等于 ±N(u,v)，彻底免疫 Earcut 狭长三角折痕
      const bnx = Tu.x * nx0 + Tv.x * ny0 + N.x * nz0;
      const bny = Tu.y * nx0 + Tv.y * ny0 + N.y * nz0;
      const bnz = Tu.z * nx0 + Tv.z * ny0 + N.z * nz0;
      const nLen = Math.hypot(bnx, bny, bnz) || 1;
      bentNorm[i * 3] = bnx / nLen;
      bentNorm[i * 3 + 1] = bny / nLen;
      bentNorm[i * 3 + 2] = bnz / nLen;

      uvs[i * 2] = (u + 1) * 0.5;
      uvs[i * 2 + 1] = (v + 1) * 0.5;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(bentPos, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(bentNorm, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    function isCutout(u, v) {
      if (v > 0.92 - 0.19 * u * u || v < -0.94) return true;
      const maxU = v >= 0.20 ? 0.92 : 0.92 * Math.pow(Math.max(0, (v + 0.94) / 1.14), 0.58);
      if (Math.abs(u) > maxU) return true;
      if (Math.abs(u) < 0.65 && v > -0.06 && v < 0.38) return true;
      if (Math.abs(u) < 0.30 && v > -0.55 && v < -0.30) return true;
      if (Math.abs(u) < 0.16 && v < -0.59 && v > -0.90) return true;
      return false;
    }

    return { geom, maskPoint, surfaceNormal, isCutout };
  }

  // 生成圆角胶囊二维轮廓
  function createCapsuleShape(w, h, r) {
    const s = new THREE.Shape();
    const hw = w / 2, hh = h / 2;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  }

  class Scene3D {
    constructor(canvas, tftCanvas, onKeyDown, onKeyUp) {
      this.canvas = canvas;
      this.tftCanvas = tftCanvas;
      this.onKeyDown = onKeyDown || function () {};
      this.onKeyUp = onKeyUp || function () {};

      this.xrayShell = false;
      this.usbConnected = false;
      this.lampConnected = true;

      this.buttons = {};
      this.buttonMeshes = [];
      this.pressedKey = null;
      this.hoveredMesh = null;

      // 相机轨道参数
      this.cam = {
        theta: 0.22,
        phi: 1.24,
        radius: 9.8,
        target: new THREE.Vector3(0.4, 0.72, 0),
        goalTheta: 0.22,
        goalPhi: 1.24,
        goalRadius: 9.8,
        goalTarget: new THREE.Vector3(0.4, 0.72, 0)
      };

      this._initThree();
      this._buildStudio();
      this._buildMask();
      this._buildController();
      this._buildCables();
      this._bindPointer();
      this._onResize();
      window.addEventListener('resize', () => this._onResize());
    }

    _initThree() {
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.94;

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
    }

    _buildStudio() {
      // 暗调室内环境光，突出面罩 4 波长光疗与手控器 TFT 屏幕发光效果
      const hemi = new THREE.HemisphereLight(0x94a3b8, 0x090d14, 0.24);
      this.scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xf1f5ff, 0.44);
      keyLight.position.set(5, 9, 7);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.normalBias = 0.035;
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.20);
      rimLight.position.set(-6, 4, -5);
      this.scene.add(rimLight);

      // 深色暗调桌面底座
      const deskGeo = new THREE.CircleGeometry(14, 64);
      const deskMat = new THREE.MeshStandardMaterial({
        color: 0x090c11,
        roughness: 0.82,
        metalness: 0.12
      });
      const desk = new THREE.Mesh(deskGeo, deskMat);
      desk.rotation.x = -Math.PI / 2;
      desk.position.y = -2.05;
      desk.receiveShadow = true;
      this.scene.add(desk);

      const grid = new THREE.PolarGridHelper(10, 12, 6, 64, 0x151d2b, 0x0f1520);
      grid.position.y = -2.045;
      this.scene.add(grid);
    }

    _buildMask() {
      this.maskGroup = new THREE.Group();
      this.maskGroup.position.set(-1.35, 0.35, 0.0);
      this.maskGroup.rotation.set(-0.14, 0.28, 0.0);
      this.scene.add(this.maskGroup);

      const { geom, maskPoint, surfaceNormal, isCutout } = createSculptedMaskGeometry();
      const maskTex = makeMaskOuterTexture();
      maskTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

      // 丝滑光泽医用白硅胶材质（柔润哑光液态硅胶质感 + 开灯次表面透光）
      this.maskInnerMat = new THREE.MeshPhysicalMaterial({
        map: maskTex,
        color: 0xf7f6f2,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.0,
        roughness: 0.24,
        metalness: 0.0,
        clearcoat: 0.50,
        clearcoatRoughness: 0.22,
        reflectivity: 0.72
      });
      const maskMesh = new THREE.Mesh(geom, this.maskInnerMat);
      maskMesh.castShadow = true;
      maskMesh.receiveShadow = false; // 关闭薄壁曲面自阴影，彻底杜绝阴影贴图条纹/刀疤
      this.maskGroup.add(maskMesh);

      // 左上太阳穴实物金属圆盘控制模块（贴合深度包裹的左太阳穴曲面，且面罩 USB 线由此引出）
      const sidePodGroup = new THREE.Group();
      const podAnchor = maskPoint(-0.92, 0.45, 0.03);
      const podNorm = surfaceNormal(-0.92, 0.45);
      sidePodGroup.position.copy(podAnchor);
      sidePodGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), podNorm);
      this.maskGroup.add(sidePodGroup);

      const podWhiteMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f3ee,
        roughness: 0.20,
        metalness: 0.0,
        clearcoat: 0.60,
        clearcoatRoughness: 0.16,
        reflectivity: 0.76
      });
      const podHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.21, 0.96, 32), podWhiteMat);
      podHousing.scale.set(0.84, 1.0, 0.56);
      podHousing.position.set(0.0, -0.14, 0.02);
      sidePodGroup.add(podHousing);

      // 香槟金拉丝金属圆盘（带倒角金属外环）
      const champagneMat = new THREE.MeshStandardMaterial({
        color: 0xd9d1c4,
        roughness: 0.22,
        metalness: 0.84
      });
      const champagneRimMat = new THREE.MeshStandardMaterial({
        color: 0x8f8576,
        roughness: 0.28,
        metalness: 0.88
      });
      const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.15, 48), champagneRimMat);
      dialRim.rotation.x = Math.PI / 2;
      dialRim.position.set(0.0, 0.13, 0.11);
      sidePodGroup.add(dialRim);

      const dialCap = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.40, 0.16, 48), champagneMat);
      dialCap.rotation.x = Math.PI / 2;
      dialCap.position.set(0.0, 0.13, 0.13);
      sidePodGroup.add(dialCap);

      // 侧壳下方小金属圆钮/徽标
      const subBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 24), champagneMat);
      subBtn.rotation.x = Math.PI / 2;
      subBtn.position.set(0.0, -0.36, 0.14);
      sidePodGroup.add(subBtn);

      // 金属圆盘出线护套（线缆从左上金属圆盘顶/后缘引出）
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.55, metalness: 0.2 });
      const cableBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.22, 16), bootMat);
      cableBoot.position.set(0.0, 0.55, 0.07);
      cableBoot.rotation.x = -0.35;
      sidePodGroup.add(cableBoot);

      this.discCablePort = new THREE.Object3D();
      this.discCablePort.position.set(0.0, 0.65, 0.03);
      sidePodGroup.add(this.discCablePort);

      // 内部 64 颗 SMD LED 灯珠阵列（紧贴硅胶面罩内壁）
      const ledGeo = new THREE.SphereGeometry(0.048, 10, 10);
      this.ledMat = new THREE.MeshStandardMaterial({
        color: 0x3a404a,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.2
      });
      this.ledMeshes = [];
      for (let v = -0.82; v <= 0.84; v += 0.20) {
        for (let u = -0.82; u <= 0.82; u += 0.22) {
          if (isCutout(u, v)) continue;
          const p = maskPoint(u, v, -0.072);
          const led = new THREE.Mesh(ledGeo, this.ledMat);
          led.position.copy(p);
          this.maskGroup.add(led);
          this.ledMeshes.push(led);
        }
      }

      // 面罩内部主发光点光源（穿透护目镜眼窗、月牙嘴口与 16 孔下巴透气孔照亮桌面）
      this.maskLight = new THREE.PointLight(0xff0000, 0, 9.5, 1.5);
      this.maskLight.position.set(0, -0.08, 0.18);
      this.maskGroup.add(this.maskLight);

      this.maskSpillLight = new THREE.PointLight(0xff0000, 0, 6.5, 1.7);
      this.maskSpillLight.position.set(0, -1.5, 0.55);
      this.maskGroup.add(this.maskSpillLight);

    }

    _buildController() {
      this.ctrlGroup = new THREE.Group();
      // 放在面罩右侧并抬高至桌面以上，确保底部 Type-C 充电口与插头完整清晰可见
      this.ctrlGroup.position.set(2.15, 1.22, 0.52);
      this.ctrlGroup.rotation.set(-0.36, -0.24, -0.05);
      this.scene.add(this.ctrlGroup);

      // 1. 人体工学胶囊外壳（包裹 DLM2601-M-V0.3 PCB 与双并 18650 电池包，前表面严格锁定 z=+0.32，背面加深至 z=-0.46 杜绝穿模）
      const shellShape = createCapsuleShape(1.56, 4.95, 0.72);
      const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
        depth: 0.56,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.09,
        bevelThickness: 0.11
      });
      shellGeo.center();

      this.shellMat = new THREE.MeshStandardMaterial({
        color: 0xbac0c8,
        roughness: 0.44,
        metalness: 0.14,
        transparent: true,
        opacity: 1.0
      });
      this.shellMesh = new THREE.Mesh(shellGeo, this.shellMat);
      this.shellMesh.position.z = -0.07; // 前端面精确保持 +0.32，后端面延展至 -0.46，完整包裹电芯零穿模
      this.shellMesh.castShadow = true;
      this.shellMesh.receiveShadow = true;
      this.ctrlGroup.add(this.shellMesh);

      // 2. 内部黑油沉金 PCB（DLM2601-M-V0.3，参照图一布局，位于 z=+0.15..+0.19）
      const pcbW = 1.32, pcbH = 4.50;
      const pcbShape = createCapsuleShape(pcbW, pcbH, 0.54);
      const pcbGeo = new THREE.ExtrudeGeometry(pcbShape, { depth: 0.04, bevelEnabled: false });
      pcbGeo.center();
      // 归一化 UV 到 [0, 1]，确保 512×1024 丝印贴图 1:1 精准对应板框与按键
      const pcbPos = pcbGeo.attributes.position;
      const pcbUv = pcbGeo.attributes.uv;
      for (let i = 0; i < pcbPos.count; i++) {
        pcbUv.setXY(i, pcbPos.getX(i) / pcbW + 0.5, pcbPos.getY(i) / pcbH + 0.5);
      }
      pcbUv.needsUpdate = true;

      const pcbFaceMat = new THREE.MeshStandardMaterial({
        map: makePcbTexture(),
        roughness: 0.36,
        metalness: 0.22
      });
      const pcbEdgeMat = new THREE.MeshStandardMaterial({
        color: 0x1e242c,
        roughness: 0.55,
        metalness: 0.15
      });
      const pcbMesh = new THREE.Mesh(pcbGeo, [pcbFaceMat, pcbEdgeMat]);
      pcbMesh.position.z = 0.17;
      this.ctrlGroup.add(pcbMesh);

      // PCB 正面 3D 立体核心器件（L6/L9 灰色屏蔽电感、U5/U6 芯片，严格位于 z=+0.19..+0.25 内不穿前壳）
      const indMat = new THREE.MeshStandardMaterial({ color: 0x8a929c, roughness: 0.42, metalness: 0.35 });
      const icMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.45, metalness: 0.2 });
      const smdParts = [
        { x: -0.44, y:  0.60, w: 0.15, h: 0.15, d: 0.055, mat: indMat }, // L6
        { x: -0.44, y:  0.86, w: 0.14, h: 0.17, d: 0.036, mat: icMat  }, // U5
        { x:  0.40, y: -1.68, w: 0.16, h: 0.16, d: 0.055, mat: indMat }, // L9
        { x:  0.40, y: -1.40, w: 0.15, h: 0.18, d: 0.036, mat: icMat  }  // U6
      ];
      smdParts.forEach(p => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), p.mat);
        m.position.set(p.x, p.y, 0.19 + p.d * 0.5);
        this.ctrlGroup.add(m);
      });

      // 2.5 蓝色热缩膜 1S2P 18650 电池包（参照图二 LYS 18650 6000mAh 3.7V 22.2Wh，位于 PCB 背面 z=-0.35..+0.09，前后均留足安全间隙零穿模）
      const batCellR = 0.205;
      const batLen = 2.02;
      const batShape = createDual18650Shape(batCellR);
      const batGeo = new THREE.ExtrudeGeometry(batShape, {
        depth: batLen,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.018,
        bevelSegments: 3,
        curveSegments: 24
      });
      batGeo.center();
      // 沿 X 轴旋转 90° 使双圆柱沿 Y 轴竖放，Z 厚度严格为 ±(0.205+0.018)=±0.223，居中于 z=-0.13 -> [-0.353, +0.093]
      batGeo.rotateX(Math.PI / 2);
      const batPos = batGeo.attributes.position;
      const batUv = batGeo.attributes.uv;
      const batHalfW = batCellR * 1.96 + 0.018;
      const batHalfH = batLen * 0.5 + 0.032;
      for (let i = 0; i < batPos.count; i++) {
        batUv.setXY(i, batPos.getX(i) / (batHalfW * 2) + 0.5, batPos.getY(i) / (batHalfH * 2) + 0.5);
      }
      batUv.needsUpdate = true;

      const batMat = new THREE.MeshStandardMaterial({
        map: makeBatteryPackTexture(),
        roughness: 0.28,
        metalness: 0.08
      });
      const batMesh = new THREE.Mesh(batGeo, batMat);
      batMesh.position.set(0, -0.58, -0.13);
      this.ctrlGroup.add(batMesh);

      // 电池包底部引出的黑/红/白三色导线（严格在壳内走线并接入 PCB 底部焊盘，零穿模）
      const leadSpecs = [
        { col: 0x181c22, dx: -0.055, padX: -0.09 }, // 黑线 (B-)
        { col: 0xdc2626, dx:  0.000, padX:  0.00 }, // 红线 (B+)
        { col: 0xf1f5f9, dx:  0.055, padX:  0.09 }  // 白线 (NTC)
      ];
      leadSpecs.forEach(ls => {
        const wireCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ls.dx, -1.61, -0.13),
          new THREE.Vector3(ls.dx * 1.25, -1.92, -0.11),
          new THREE.Vector3(ls.padX, -2.08, 0.02),
          new THREE.Vector3(ls.padX, -2.04, 0.15)
        ]);
        const wireGeo = new THREE.TubeGeometry(wireCurve, 18, 0.019, 8, false);
        const wireMat = new THREE.MeshStandardMaterial({ color: ls.col, roughness: 0.55, metalness: 0.05 });
        this.ctrlGroup.add(new THREE.Mesh(wireGeo, wireMat));
      });

      // 3. 顶部圆形 160x160 TFT 屏幕（实时 CanvasTexture）
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.66, 0.07, 48),
        new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.22, metalness: 0.5 })
      );
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 1.58, 0.31);
      this.ctrlGroup.add(bezel);

      this.tftTexture = new THREE.CanvasTexture(this.tftCanvas);
      this.tftTexture.encoding = THREE.sRGBEncoding;
      this.tftTexture.minFilter = THREE.LinearFilter;
      this.tftTexture.magFilter = THREE.LinearFilter;
      this.tftMat = new THREE.MeshBasicMaterial({ map: this.tftTexture });
      const tftDisc = new THREE.Mesh(new THREE.CircleGeometry(0.57, 48), this.tftMat);
      tftDisc.position.set(0, 1.58, 0.352);
      this.ctrlGroup.add(tftDisc);

      this.tftLight = new THREE.PointLight(0xbfd4ff, 0, 1.35, 2.0);
      this.tftLight.position.set(0, 1.58, 0.56);
      this.ctrlGroup.add(this.tftLight);

      // 4. 中央竖向胶囊 S1 周围的 LED1/LED2 绿色跑道形导光环（居中于四波长键之间）
      const pillY = 0.08;
      const pillW = 0.34, pillH = 0.88, pillR = 0.17;
      this.indRingMat = new THREE.MeshStandardMaterial({
        color: 0x1b3322,
        emissive: new THREE.Color(0x00ff44),
        emissiveIntensity: 0.0,
        roughness: 0.25
      });
      const ringOuter = createCapsuleShape(pillW + 0.10, pillH + 0.10, pillR + 0.05);
      const ringInner = createCapsuleShape(pillW + 0.01, pillH + 0.01, pillR + 0.005);
      ringOuter.holes.push(ringInner);
      const indRingGeo = new THREE.ExtrudeGeometry(ringOuter, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.010,
        bevelSegments: 3
      });
      indRingGeo.center();
      const indRing = new THREE.Mesh(indRingGeo, this.indRingMat);
      indRing.position.set(0, pillY, 0.33);
      this.ctrlGroup.add(indRing);

      this.indLight = new THREE.PointLight(0x22ff55, 0, 1.8, 2);
      this.indLight.position.set(0, pillY, 0.58);
      this.ctrlGroup.add(this.indLight);

      // 5. 7 颗物理按键：左右 3×2 对称圆键 + 中央竖向长圆胶囊电源键 S1
      const btnSpecs = [
        { key: '460',        label: '460', sub: 'S6', x: -0.49, y:  0.42, r: 0.19, col: '#38bdf8' },
        { key: '630',        label: '630', sub: 'S4', x:  0.49, y:  0.42, r: 0.19, col: '#f87171' },
        { key: '590',        label: '590', sub: 'S5', x: -0.49, y: -0.26, r: 0.19, col: '#facc15' },
        { key: '940',        label: '940', sub: 'S7', x:  0.49, y: -0.26, r: 0.19, col: '#e2e8f0' },
        { key: 'time',       label: '时间', sub: 'S2', x: -0.49, y: -1.04, r: 0.19, col: '#94a3b8' },
        { key: 'brightness', label: '亮度', sub: 'S3', x:  0.49, y: -1.04, r: 0.19, col: '#94a3b8' }
      ];

      btnSpecs.forEach(spec => {
        const tex = makeLabelTexture(spec.label, spec.sub, spec.col, false);
        const sideMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.45, metalness: 0.2 });
        const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.1 });
        const geo = new THREE.CylinderGeometry(spec.r, spec.r * 1.05, 0.11, 28);
        const mesh = new THREE.Mesh(geo, [sideMat, topMat, sideMat]);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(spec.x, spec.y, 0.34);
        mesh.userData = { keyName: spec.key, restZ: 0.34, topMat };
        this.ctrlGroup.add(mesh);
        this.buttons[spec.key] = mesh;
        this.buttonMeshes.push(mesh);
      });

      // 中央竖向胶囊电源键 S1（居中于 460/630 与 590/940 之间）
      const pillShape = createCapsuleShape(pillW, pillH, pillR);
      const pillGeo = new THREE.ExtrudeGeometry(pillShape, {
        depth: 0.095,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.010,
        bevelSegments: 3
      });
      pillGeo.center();
      const pillPos = pillGeo.attributes.position;
      const pillUv = pillGeo.attributes.uv;
      for (let i = 0; i < pillPos.count; i++) {
        pillUv.setXY(i, pillPos.getX(i) / pillW + 0.5, pillPos.getY(i) / pillH + 0.5);
      }
      pillUv.needsUpdate = true;
      const pillSideMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.45, metalness: 0.2 });
      const pillTopMat = new THREE.MeshStandardMaterial({ map: makePowerPillTexture(), roughness: 0.36, metalness: 0.1 });
      const pillMesh = new THREE.Mesh(pillGeo, [pillTopMat, pillSideMat]);
      pillMesh.position.set(0, pillY, 0.34);
      pillMesh.userData = { keyName: 'start', restZ: 0.34, topMat: pillTopMat };
      this.ctrlGroup.add(pillMesh);
      this.buttons['start'] = pillMesh;
      this.buttonMeshes.push(pillMesh);

      const portMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.85 });
      // 顶部：面罩灯板 USB 接口
      const topLampPort = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.22), portMat);
      topLampPort.position.set(0, 2.55, 0);
      this.ctrlGroup.add(topLampPort);

      // 底部：Type-C 充电接口
      const bottomChargePort = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.16), portMat);
      bottomChargePort.position.set(0, -2.55, 0);
      this.ctrlGroup.add(bottomChargePort);
    }

    _buildCables() {
      const cableMat = new THREE.MeshStandardMaterial({ color: 0x242a35, roughness: 0.65, metalness: 0.15 });
      const plugMat = new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.42, metalness: 0.38 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.92 });

      // 1. 底部 Type-C 充电插头与线缆（随 usbConnected 向下平滑插拔）
      this.usbGroup = new THREE.Group();
      this.ctrlGroup.add(this.usbGroup);

      const usbMetal = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.12), metalMat);
      usbMetal.position.set(0, -2.65, 0);
      this.usbGroup.add(usbMetal);

      const usbBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.22), plugMat);
      usbBody.position.set(0, -3.02, 0);
      this.usbGroup.add(usbBody);

      const usbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -3.30, 0),
        new THREE.Vector3(0.22, -3.55, 0.05),
        new THREE.Vector3(1.10, -3.55, -0.45),
        new THREE.Vector3(2.40, -3.45, -1.20)
      ]);
      const usbCord = new THREE.Mesh(new THREE.TubeGeometry(usbCurve, 24, 0.062, 10, false), cableMat);
      this.usbGroup.add(usbCord);
      this.usbGroup.position.y = -0.95; // 初始拔出位

      // 2. 顶部面罩 USB 插头（挂载于手控器顶部，随 lampConnected 平滑插拔）
      this.lampPlugGroup = new THREE.Group();
      this.ctrlGroup.add(this.lampPlugGroup);

      const lampMetal = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.16), metalMat);
      lampMetal.position.set(0, 2.66, 0);
      this.lampPlugGroup.add(lampMetal);

      const lampBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.28), plugMat);
      lampBody.position.set(0, 3.06, 0);
      lampBody.userData = { isLampPlug: true };
      this.lampPlugGroup.add(lampBody);
      this.lampPlugHitMesh = lampBody;

      // 顶部面罩 USB 连接线（从手控器顶部 USB 插头弧形绕至面罩左上金属圆盘出线口）
      this.ctrlGroup.updateMatrixWorld(true);
      this.maskGroup.updateMatrixWorld(true);
      const startW = this.ctrlGroup.localToWorld(new THREE.Vector3(0, 3.36, 0));
      const mid1W = this.ctrlGroup.localToWorld(new THREE.Vector3(-0.22, 4.15, -0.28));
      const discPortW = new THREE.Vector3();
      this.discCablePort.getWorldPosition(discPortW);
      const discExitW = discPortW.clone().add(new THREE.Vector3(-0.35, 0.72, -0.45));

      this.lampCordGroup = new THREE.Group();
      this.scene.add(this.lampCordGroup);
      const lampCurve = new THREE.CatmullRomCurve3([
        startW,
        mid1W,
        new THREE.Vector3(0.45, 3.55, -1.35),
        new THREE.Vector3(-1.35, 3.15, -1.45),
        discExitW,
        discPortW
      ]);
      const lampCord = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 56, 0.058, 16, false), cableMat);
      this.lampCordGroup.add(lampCord);
    }

    _bindPointer() {
      let dragging = false;
      let dragButton = 0;
      let lastX = 0, lastY = 0;
      const activePointers = new Map();
      let pinchLastDist = 0;
      let pinchLastMidX = 0;
      let pinchLastMidY = 0;

      const updatePointer = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const hitButton = () => {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.buttonMeshes, false);
        return hits.length > 0 ? hits[0].object : null;
      };

      const getPinchMetrics = () => {
        const pts = Array.from(activePointers.values());
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        return {
          dist: Math.hypot(dx, dy) || 1,
          midX: (pts[0].x + pts[1].x) * 0.5,
          midY: (pts[0].y + pts[1].y) * 0.5
        };
      };

      this.canvas.addEventListener('contextmenu', e => e.preventDefault());

      this.canvas.addEventListener('pointerdown', (e) => {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}

        // 双指触控进入缩放 + 平移模式
        if (activePointers.size === 2) {
          if (this.pressedKey) {
            this.setButtonVisualPressed(this.pressedKey, false);
            const k = this.pressedKey;
            this.pressedKey = null;
            this.onKeyUp(k);
          }
          dragging = false;
          const m = getPinchMetrics();
          pinchLastDist = m.dist;
          pinchLastMidX = m.midX;
          pinchLastMidY = m.midY;
          return;
        }
        if (activePointers.size > 2) return;

        updatePointer(e);
        if (e.button === 0 || e.pointerType === 'touch') {
          const hit = hitButton();
          if (hit) {
            this.pressedKey = hit.userData.keyName;
            this.setButtonVisualPressed(this.pressedKey, true);
            this.onKeyDown(this.pressedKey);
            return;
          }
          if (this.lampPlugHitMesh && this.lampPlugGroup.visible) {
            this.raycaster.setFromCamera(this.pointer, this.camera);
            if (this.raycaster.intersectObject(this.lampPlugHitMesh, false).length > 0) {
              if (this.onLampPlugClick) this.onLampPlugClick();
              return;
            }
          }
        }
        dragging = true;
        dragButton = e.button;
        lastX = e.clientX;
        lastY = e.clientY;
      });

      window.addEventListener('pointermove', (e) => {
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        // 双指缩放 + 双指平移（手机触控）
        if (activePointers.size >= 2) {
          const m = getPinchMetrics();
          if (pinchLastDist > 0) {
            const scale = pinchLastDist / m.dist;
            this.cam.goalRadius = Math.max(3.0, Math.min(16.0, this.cam.goalRadius * scale));
            const dx = m.midX - pinchLastMidX;
            const dy = m.midY - pinchLastMidY;
            const panScale = this.cam.radius * 0.0018;
            const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
            const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
            this.cam.goalTarget.addScaledVector(right, -dx * panScale);
            this.cam.goalTarget.addScaledVector(up, dy * panScale);
          }
          pinchLastDist = m.dist;
          pinchLastMidX = m.midX;
          pinchLastMidY = m.midY;
          return;
        }

        updatePointer(e);
        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          if (dragButton === 0 || e.pointerType === 'touch') {
            this.cam.goalTheta -= dx * 0.007;
            this.cam.goalPhi = Math.max(0.25, Math.min(Math.PI - 0.28, this.cam.goalPhi - dy * 0.007));
          } else if (dragButton === 2) {
            const panScale = this.cam.radius * 0.0014;
            const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
            const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
            this.cam.goalTarget.addScaledVector(right, -dx * panScale);
            this.cam.goalTarget.addScaledVector(up, dy * panScale);
          }
          return;
        }
        if (e.pointerType === 'mouse') {
          const hit = hitButton();
          if (this.hoveredMesh !== hit) {
            if (this.hoveredMesh) this.hoveredMesh.userData.topMat.emissive.setHex(0x000000);
            this.hoveredMesh = hit;
            if (this.hoveredMesh) {
              this.hoveredMesh.userData.topMat.emissive.setHex(0x223344);
              this.canvas.style.cursor = 'pointer';
            } else {
              this.canvas.style.cursor = 'grab';
            }
          }
        }
      });

      const releasePointer = (e) => {
        if (e && e.pointerId !== undefined) {
          activePointers.delete(e.pointerId);
        } else {
          activePointers.clear();
        }
        if (activePointers.size === 1) {
          // 双指抬起一指时平滑续接单指旋转，防止画面跳动
          const rem = Array.from(activePointers.values())[0];
          lastX = rem.x;
          lastY = rem.y;
          dragButton = 0;
          dragging = true;
          pinchLastDist = 0;
          return;
        }
        pinchLastDist = 0;
        if (this.pressedKey) {
          this.setButtonVisualPressed(this.pressedKey, false);
          const k = this.pressedKey;
          this.pressedKey = null;
          this.onKeyUp(k);
        }
        dragging = false;
      };
      window.addEventListener('pointerup', releasePointer);
      window.addEventListener('pointercancel', releasePointer);
      window.addEventListener('blur', () => releasePointer(null));

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.cam.goalRadius = Math.max(3.0, Math.min(16.0, this.cam.goalRadius * (1 + e.deltaY * 0.001)));
      }, { passive: false });
    }

    setButtonVisualPressed(keyName, pressed) {
      const mesh = this.buttons[keyName];
      if (!mesh) return;
      mesh.position.z = pressed ? (mesh.userData.restZ - 0.045) : mesh.userData.restZ;
    }

    setCameraPreset(name) {
      const presets = {
        overview:   { theta: 0.22, phi: 1.24, radius: 9.8, target: [0.4, 0.72, 0.0] },
        mask_front: { theta: 0.24, phi: 1.42, radius: 5.2, target: [-1.35, 0.35, 0.1] },
        mask_back:  { theta: 3.35, phi: 1.42, radius: 5.0, target: [-1.35, 0.35, -0.1] },
        controller: { theta: -0.22, phi: 1.15, radius: 6.2, target: [2.15, 0.88, 0.52] }
      };
      const p = presets[name] || presets.overview;
      this.cam.goalTheta = p.theta;
      this.cam.goalPhi = p.phi;
      this.cam.goalRadius = p.radius;
      this.cam.goalTarget.set(p.target[0], p.target[1], p.target[2]);
    }

    setXrayShell(enabled) {
      this.xrayShell = !!enabled;
      this.shellMat.opacity = this.xrayShell ? 0.24 : 1.0;
      this.shellMat.depthWrite = !this.xrayShell;
      this.shellMat.needsUpdate = true;
    }

    setUsbConnected(connected) { this.usbConnected = !!connected; }

    setLampConnected(connected) {
      this.lampConnected = !!connected;
      this.lampCordGroup.visible = this.lampConnected;
    }

    // 根据固件实时 PWM、TFT 背光与 LED1 指示灯状态更新 3D 光效与屏幕纹理
    syncFirmware(fw, screenState) {
      if (this.tftTexture) this.tftTexture.needsUpdate = true;

      // 0. 圆形 TFT 屏幕背光与出图光晕（0~160ms 先亮微弱冷灰背光，160ms 后正常出图）
      if (this.tftLight) {
        if (screenState && screenState.displayOn) {
          this.tftLight.color.setHex(0xdbeafe);
          this.tftLight.intensity = 0.52;
        } else if (screenState && screenState.backlightOn) {
          this.tftLight.color.setHex(0x8aa4d6);
          this.tftLight.intensity = 0.22;
        } else {
          this.tftLight.intensity = 0.0;
        }
      }

      // 1. LED1/LED2 绿灯环
      this.indRingMat.emissiveIntensity = fw.led1Visible ? 2.4 : 0.0;
      this.indLight.intensity = fw.led1Visible ? 1.3 : 0.0;

      // 2. 四路治疗灯物理线性混光合成（1:1 对齐 app_therapy.c 15 种组合实机观感）
      // 顺序：0=590黄, 1=630红, 2=460蓝, 3=940近红外（不可见光，不污染可见光色度）
      const d590 = fw.pwmTargets[0] / 1000;
      const d630 = fw.pwmTargets[1] / 1000;
      const d460 = fw.pwmTargets[2] / 1000;
      const d940 = fw.pwmTargets[3] / 1000;

      const visDuty = d590 + d630 + d460;
      const totalDuty = visDuty + d940;
      const lampOn = fw.lampConnected && totalDuty > 0.001;

      if (lampOn && visDuty > 0.001) {
        // 真实半导体光效线性叠加（Three.js sRGBEncoding 自动做 Linear->sRGB 伽马映射）：
        // - 590+460（50:50 无红光）：互补色白光效应，呈现纯净自然白光 (#fcfdff)
        // - 590+630+460（30:20:50）及四路全开：高占比 460nm 蓝光 + 630nm 红光压过弱绿光，呈现与实拍一致的偏紫色 (#c563ff)
        let r = d590 * 0.88 + d630 * 1.55 + d460 * 0.008;
        let g = d590 * 0.38 + d630 * 0.004 + d460 * 0.032;
        const b = d590 * 0.00 + d630 * 0.001 + d460 * 2.05;
        const pureYb = Math.max(0, Math.min(d590, d460) - d630 * 1.5);
        if (pureYb > 0) {
          r += pureYb * 1.15;
          g += pureYb * 1.62;
        }
        const maxC = Math.max(r, g, b, 0.001);
        const col = new THREE.Color(r / maxC, g / maxC, b / maxC);
        const powerFactor = Math.min(1.25, visDuty * 1.15);
        this.ledMat.emissive.copy(col);
        this.ledMat.emissiveIntensity = 1.6 + powerFactor * 2.2;
        this.maskInnerMat.emissive.copy(col);
        // 柔雾白硅胶开灯时的半透次表面透光效果
        this.maskInnerMat.emissiveIntensity = 0.14 + powerFactor * 0.22;
        this.maskLight.color.copy(col);
        this.maskLight.intensity = 1.4 + powerFactor * 2.8;
        this.maskSpillLight.color.copy(col);
        this.maskSpillLight.intensity = 0.85 + powerFactor * 1.7;
      } else if (lampOn && d940 > 0.001) {
        // 仅开启 940nm 近红外：人眼几乎不可见，仅灯珠芯片保留极微弱暗红芯点，无面罩/桌面红光外溢
        this.ledMat.emissive.setHex(0x2a0204);
        this.ledMat.emissiveIntensity = 0.55 * Math.min(1.0, d940 / 0.85);
        this.maskInnerMat.emissiveIntensity = 0;
        this.maskLight.intensity = 0;
        this.maskSpillLight.intensity = 0;
      } else {
        this.ledMat.emissiveIntensity = 0;
        this.maskInnerMat.emissiveIntensity = 0;
        this.maskLight.intensity = 0;
        this.maskSpillLight.intensity = 0;
      }

      // 3. 底部 Type-C 充电线插拔平滑动画
      const goalUsbY = this.usbConnected ? 0.0 : -0.95;
      this.usbGroup.position.y += (goalUsbY - this.usbGroup.position.y) * 0.16;
      this.usbGroup.visible = this.usbGroup.position.y > -0.88;

      // 4. 顶部面罩 USB 插头插拔平滑动画
      const goalLampY = this.lampConnected ? 0.0 : 0.85;
      this.lampPlugGroup.position.y += (goalLampY - this.lampPlugGroup.position.y) * 0.16;
      this.lampPlugGroup.visible = this.lampPlugGroup.position.y < 0.78;
    }

    renderFrame() {
      // 平滑相机阻尼插值
      const lerp = 0.12;
      this.cam.theta += (this.cam.goalTheta - this.cam.theta) * lerp;
      this.cam.phi += (this.cam.goalPhi - this.cam.phi) * lerp;
      this.cam.radius += (this.cam.goalRadius - this.cam.radius) * lerp;
      this.cam.target.lerp(this.cam.goalTarget, lerp);

      const sinPhi = Math.sin(this.cam.phi);
      this.camera.position.set(
        this.cam.target.x + this.cam.radius * sinPhi * Math.sin(this.cam.theta),
        this.cam.target.y + this.cam.radius * Math.cos(this.cam.phi),
        this.cam.target.z + this.cam.radius * sinPhi * Math.cos(this.cam.theta)
      );
      this.camera.lookAt(this.cam.target);
      this.renderer.render(this.scene, this.camera);
    }

    _onResize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth || 800;
      const h = parent.clientHeight || 600;
      const aspect = w / h;
      this.camera.aspect = aspect;
      // 竖屏手机端自动补偿垂直视场角，确保面罩与手控器完整同框不被左右裁切
      if (aspect < 1.25) {
        const baseTan = Math.tan((38 * Math.PI / 180) * 0.5);
        const effAspect = Math.max(aspect, 0.62);
        const newFov = (2 * Math.atan(baseTan * (1.25 / effAspect)) * 180) / Math.PI;
        this.camera.fov = Math.min(56, Math.max(38, newFov));
      } else {
        this.camera.fov = 38;
      }
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }
  }

  global.DLM_SIM = global.DLM_SIM || {};
  global.DLM_SIM.Scene3D = Scene3D;
})(window);

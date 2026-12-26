(function (global) {
  'use strict';

  const C = global.DLM_SIM.CONST;

  // 严格对应 ui_screen.c 的 RGB565 配色映射
  const COL_BG = '#080008';
  const COL_LINE = '#212021';
  const COL_GRAY = '#313031';
  const COL_WHITE = '#ffffff';
  const COL_YELLOW = '#ffe000';
  const COL_RED = '#ff0000';
  const COL_BLUE = '#0070ff';
  const COL_GREEN = '#00ff00';
  const COL_DIM = {
    [C.CH_YELLOW]: '#424100',
    [C.CH_RED]: '#420000',
    [C.CH_BLUE]: '#0c2052',
    [C.CH_NIR_940]: '#424142'
  };
  const COL_BRIGHT = {
    [C.CH_YELLOW]: COL_YELLOW,
    [C.CH_RED]: COL_RED,
    [C.CH_BLUE]: COL_BLUE,
    [C.CH_NIR_940]: COL_WHITE
  };

  // 四象限面罩中心坐标 (完全对应 bsp_tft.c s_mask_rect: 32..72 -> 52, 88..128 -> 108)
  // 上左=蓝(460), 上右=红(630), 下左=黄(590), 下右=白(940)
  const QUAD_CENTER = {
    [C.CH_BLUE]: { x: 52, y: 52 },
    [C.CH_RED]: { x: 108, y: 52 },
    [C.CH_YELLOW]: { x: 52, y: 108 },
    [C.CH_NIR_940]: { x: 108, y: 108 }
  };

  // 严格对应 bsp_tft.c:74-88 & ui_screen.h / ui_battery.h / ui_duration.h 的精确局部刷新窗口
  const RECT_MASK = [
    { x: 32, y: 88, w: 41, h: 41 }, // CH_YELLOW
    { x: 88, y: 32, w: 41, h: 41 }, // CH_RED
    { x: 32, y: 32, w: 41, h: 41 }, // CH_BLUE
    { x: 88, y: 88, w: 41, h: 41 }  // CH_NIR_940
  ];
  const RECT_CROSS_V = { x: 78, y: 33, w: 5, h: 94 };
  const RECT_CROSS_H = { x: 22, y: 78, w: 117, h: 5 };
  const RECT_CENTER_TAG = { x: 67, y: 75, w: 27, h: 9 };
  const RECT_DURATION = { x: 56, y: 12, w: 48, h: 20 };
  const RECT_BATTERY = { x: 64, y: 127, w: 32, h: 24 };
  const RECT_OFF_CHARGE_BAT = { x: 48, y: 56, w: 64, h: 48 };
  const RECT_TIME = [
    [{ x: 52, y: 149, w: 28, h: 9 }, { x: 27, y: 134, w: 24, h: 18 }, { x: 9, y: 110, w: 18, h: 24 }, { x: 3, y: 81, w: 9, h: 28 }],
    [{ x: 81, y: 3, w: 28, h: 9 },   { x: 110, y: 9, w: 24, h: 18 },  { x: 134, y: 27, w: 18, h: 24 }, { x: 149, y: 52, w: 9, h: 28 }],
    [{ x: 52, y: 3, w: 28, h: 9 },   { x: 27, y: 9, w: 24, h: 18 },   { x: 9, y: 27, w: 18, h: 24 },   { x: 3, y: 52, w: 9, h: 28 }],
    [{ x: 81, y: 149, w: 28, h: 9 }, { x: 110, y: 134, w: 24, h: 18 }, { x: 134, y: 110, w: 18, h: 24 }, { x: 149, y: 81, w: 9, h: 28 }]
  ];

  // 6 MHz SPI (SPI_CLK_DIV_8 @ 48MHz CMS80F2639) 真实有效像素吞吐速率（含 8051 像素计算 + 偶数行片选开销）
  // 理论线速 6Mbps / 16bit = 375 px/ms；实板有效速率：
  // - 纯色整屏填充 (Tft_SendSolidPixels): ~310 px/ms (~82 ms / 整屏，16 行/片)
  // - 常规整屏首帧 (Tft_RenderNormalFullRow): ~260 px/ms (~98 ms / 整屏，在 120ms SLPOUT 内写完)
  // - 局部计算区域 (UiScreen_GetPixel): ~210 px/ms (42x42≈8.4ms, 时间格≈2.5ms, 电池≈3.8ms, 关机大电池≈14.6ms)
  const SPI_PX_PER_MS_SOLID = 310;
  const SPI_PX_PER_MS_FULL = 260;
  const SPI_PX_PER_MS_RECT = 210;
  const TFT_TIME_RECT_MARGIN = 2;
  const TFT_SLEEP_OUT_GRAM_START_MS = 50; // 5ms RST + 35ms WAIT + 10ms SLPOUT_GRAM_MS

  function alignRectEven(r) {
    const x0 = r.x & 0xFE;
    const y0 = r.y & 0xFE;
    const x1 = Math.min(159, (r.x + r.w - 1) | 1);
    const y1 = Math.min(159, (r.y + r.h - 1) | 1);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  function cloneState(s) {
    if (!s) return null;
    return {
      page: s.page,
      backlightOn: !!s.backlightOn,
      displayOn: !!s.displayOn,
      agingScreen: s.agingScreen || 0,
      selectedMask: s.selectedMask || 0,
      editingCh: (s.editingCh === undefined) ? 4 : s.editingCh,
      displaySeconds: s.displaySeconds || 0,
      batteryReady: !!s.batteryReady,
      batteryPct: s.batteryPct || 0,
      debugBatteryPct: !!s.debugBatteryPct,
      chargingMode: s.chargingMode || 0,
      offChargeCells: s.offChargeCells || 0,
      chargeFull: !!s.chargeFull,
      chState: s.chState ? s.chState.slice() : [0, 0, 0, 0],
      chIntensity: s.chIntensity ? s.chIntensity.slice() : [0, 0, 0, 0],
      chTimeLevel: s.chTimeLevel ? s.chTimeLevel.slice() : [0, 0, 0, 0]
    };
  }

  class TftRenderer {
    constructor(mirrorCanvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 160;
      this.canvas.height = 160;
      this.ctx = this.canvas.getContext('2d');

      // 真实 GC9D01N 双缓冲模拟：targetCanvas 为最新目标帧，gramCanvas 为经 6 MHz SPI 逐片写入后的实际屏显 GRAM
      this.targetCanvas = document.createElement('canvas');
      this.targetCanvas.width = 160;
      this.targetCanvas.height = 160;
      this.targetCtx = this.targetCanvas.getContext('2d');

      this.gramCanvas = document.createElement('canvas');
      this.gramCanvas.width = 160;
      this.gramCanvas.height = 160;
      this.gramCtx = this.gramCanvas.getContext('2d');
      this.gramCtx.fillStyle = '#000000';
      this.gramCtx.fillRect(0, 0, 160, 160);

      this.mirrorCanvas = mirrorCanvas;
      this.mirrorCtx = mirrorCanvas ? mirrorCanvas.getContext('2d') : null;

      this._resetSpiState();
    }

    _resetSpiState() {
      this.prevState = null;
      this.gramBootStarted = false;
      this.fullDirty = false;
      this.batteryDirty = false;
      this.durationDirty = false;
      this.crossVDirty = false;
      this.crossHDirty = false;
      this.centerTagDirty = false;
      this.intensityDirty = [false, false, false, false];
      this.maskDirty = [false, false, false, false];
      this.timeDirty = [
        [false, false, false, false],
        [false, false, false, false],
        [false, false, false, false],
        [false, false, false, false]
      ];
      this.activeJob = null;
      this.spiPixelBudget = 0;
      this.spiStats = { busy: false, clockMhz: 6, lastMs: 0, jobLabel: 'IDLE' };
    }

    _renderTargetFrame(state) {
      const ctx = this.targetCtx;
      ctx.save();
      ctx.clearRect(0, 0, 160, 160);

      if (state.agingScreen >= C.UI_AGING_SCREEN_YELLOW) {
        const agingCols = {
          [C.UI_AGING_SCREEN_YELLOW]: COL_YELLOW,
          [C.UI_AGING_SCREEN_BLUE]: '#0000ff',
          [C.UI_AGING_SCREEN_RED]: COL_RED,
          [C.UI_AGING_SCREEN_WHITE]: COL_WHITE
        };
        ctx.fillStyle = agingCols[state.agingScreen] || COL_BG;
        ctx.fillRect(0, 0, 160, 160);
        ctx.restore();
        return;
      }

      if (state.page === 'OFF_CHARGE') {
        this._drawOffChargePage(ctx, state);
        ctx.restore();
        return;
      }

      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, 160, 160);

      // 1. 外圈四象限时间胶囊弧 (6 / 10 / 15 / 20 min)
      this._drawOuterTimeArcs(ctx, state);
      // 2. 中央十字线 + 编辑态对称渐变光晕
      this._drawCrosshair(ctx, state.editingCh);
      // 3. 四个象限面罩图标 + 3 档强度环
      for (let ch = 0; ch < 4; ch++) {
        this._drawQuadrantWidget(ctx, ch, state);
      }
      // 4. 顶部 MM:SS 倒计时
      this._drawDuration(ctx, state.displaySeconds);
      // 5. 底部电池图标
      this._drawBattery(ctx, state);
      // 6. 老化模式中央 "AG" 标识，或调试模式下中央电量百分比
      if (state.agingScreen === C.UI_AGING_SCREEN_NORMAL) {
        ctx.fillStyle = COL_BG;
        ctx.fillRect(74, 75, 13, 10);
        ctx.fillStyle = COL_YELLOW;
        ctx.font = 'bold 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AG', 80, 80);
      } else if (state.debugBatteryPct && state.agingScreen === C.UI_AGING_SCREEN_NONE) {
        ctx.fillStyle = COL_BG;
        ctx.fillRect(67, 75, 26, 10);
        ctx.fillStyle = COL_WHITE;
        ctx.font = 'bold 8px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.batteryReady ? `${state.batteryPct}%` : '--%', 80, 80);
      }
      ctx.restore();
    }

    // 严格同步 bsp_tft.c Tft_SetScreenState() 的脏区域判定逻辑
    _diffStateToDirty(next) {
      const prev = this.prevState;
      const nextOffChg = (next.page === 'OFF_CHARGE');
      const prevOffChg = prev ? (prev.page === 'OFF_CHARGE') : false;

      if (!prev || nextOffChg !== prevOffChg ||
          next.agingScreen >= C.UI_AGING_SCREEN_YELLOW ||
          prev.agingScreen >= C.UI_AGING_SCREEN_YELLOW) {
        const modeChanged = !prev || nextOffChg !== prevOffChg ||
                            (next.agingScreen !== prev.agingScreen);
        if (modeChanged) {
          this.activeJob = null;
          this.fullDirty = true;
          this.batteryDirty = false;
          this.durationDirty = false;
          this.crossVDirty = false;
          this.crossHDirty = false;
          this.centerTagDirty = false;
          for (let i = 0; i < 4; i++) {
            this.intensityDirty[i] = false;
            this.maskDirty[i] = false;
            for (let s = 0; s < 4; s++) this.timeDirty[i][s] = false;
          }
          this.prevState = cloneState(next);
          return;
        }
      }

      if (nextOffChg) {
        if (next.offChargeCells !== prev.offChargeCells) this.batteryDirty = true;
        this.prevState = cloneState(next);
        return;
      }

      if (next.agingScreen >= C.UI_AGING_SCREEN_YELLOW) {
        this.prevState = cloneState(next);
        return;
      }

      for (let i = 0; i < 4; i++) {
        const oldVis = ((prev.selectedMask & (1 << i)) !== 0) && (prev.chState[i] !== C.CH_FINISHED);
        const newVis = ((next.selectedMask & (1 << i)) !== 0) && (next.chState[i] !== C.CH_FINISHED);
        if (oldVis !== newVis) this.maskDirty[i] = true;
        if (oldVis !== newVis || next.chTimeLevel[i] !== prev.chTimeLevel[i]) {
          for (let seg = 0; seg < 4; seg++) {
            if (!newVis || next.chTimeLevel[i] < prev.chTimeLevel[i] ||
                (newVis && seg < next.chTimeLevel[i]) !== (oldVis && seg < prev.chTimeLevel[i])) {
              this.timeDirty[i][seg] = true;
            }
          }
        }
        if (next.chIntensity[i] !== prev.chIntensity[i]) this.intensityDirty[i] = true;
      }

      if (next.editingCh !== prev.editingCh) {
        this.crossVDirty = true;
        this.crossHDirty = true;
        this.centerTagDirty = true;
      }
      if (next.agingScreen !== prev.agingScreen) {
        this.centerTagDirty = true;
      }
      if (next.displaySeconds !== prev.displaySeconds) {
        this.durationDirty = true;
      }
      if (next.batteryPct !== prev.batteryPct ||
          next.chargingMode !== prev.chargingMode ||
          next.batteryReady !== prev.batteryReady) {
        this.batteryDirty = true;
      }
      if (next.debugBatteryPct !== prev.debugBatteryPct ||
          (next.debugBatteryPct && next.agingScreen === C.UI_AGING_SCREEN_NONE &&
           (next.batteryReady !== prev.batteryReady || next.batteryPct !== prev.batteryPct))) {
        this.centerTagDirty = true;
      }
      this.prevState = cloneState(next);
    }

    // 严格按 bsp_tft.c:731-776 优先级取出下一个 SPI 传输窗口
    _pickNextJob(state) {
      if (this.fullDirty) {
        this.fullDirty = false;
        const isSolid = (state.page !== 'OFF_CHARGE' && state.agingScreen >= C.UI_AGING_SCREEN_YELLOW);
        return {
          label: isSolid ? 'FULL SOLID' : 'FULL FRAME',
          rect: { x: 0, y: 0, w: 160, h: 160 },
          row: 0,
          sliceRows: 16,
          pxPerMs: isSolid ? SPI_PX_PER_MS_SOLID : SPI_PX_PER_MS_FULL,
          startedMs: 0
        };
      }
      if (state.agingScreen >= C.UI_AGING_SCREEN_YELLOW) return null;
      if (this.batteryDirty) {
        this.batteryDirty = false;
        const isOffChg = (state.page === 'OFF_CHARGE');
        const r = alignRectEven(isOffChg ? RECT_OFF_CHARGE_BAT : RECT_BATTERY);
        return { label: isOffChg ? 'OFF_BAT' : 'BAT', rect: r, row: 0, sliceRows: 4, pxPerMs: SPI_PX_PER_MS_RECT };
      }
      if (state.page === 'OFF_CHARGE') return null;
      if (this.durationDirty) {
        this.durationDirty = false;
        return { label: 'TIME_STR', rect: alignRectEven(RECT_DURATION), row: 0, sliceRows: 4, pxPerMs: SPI_PX_PER_MS_RECT };
      }
      if (this.crossVDirty) {
        this.crossVDirty = false;
        return { label: 'CROSS_V', rect: alignRectEven(RECT_CROSS_V), row: 0, sliceRows: 16, pxPerMs: SPI_PX_PER_MS_RECT };
      }
      if (this.crossHDirty) {
        this.crossHDirty = false;
        return { label: 'CROSS_H', rect: alignRectEven(RECT_CROSS_H), row: 0, sliceRows: 6, pxPerMs: SPI_PX_PER_MS_RECT };
      }
      if (this.centerTagDirty) {
        this.centerTagDirty = false;
        return { label: 'TAG', rect: alignRectEven(RECT_CENTER_TAG), row: 0, sliceRows: 10, pxPerMs: SPI_PX_PER_MS_RECT };
      }
      for (let i = 0; i < 4; i++) {
        if (this.intensityDirty[i]) {
          this.intensityDirty[i] = false;
          return { label: `INT_${i}`, rect: alignRectEven(RECT_MASK[i]), row: 0, sliceRows: 6, pxPerMs: SPI_PX_PER_MS_RECT };
        }
      }
      for (let i = 0; i < 4; i++) {
        for (let seg = 0; seg < 4; seg++) {
          if (this.timeDirty[i][seg]) {
            this.timeDirty[i][seg] = false;
            const raw = RECT_TIME[i][seg];
            const x0 = Math.max(0, raw.x - TFT_TIME_RECT_MARGIN);
            const y0 = Math.max(0, raw.y - TFT_TIME_RECT_MARGIN);
            const x1 = Math.min(159, raw.x + raw.w - 1 + TFT_TIME_RECT_MARGIN);
            const y1 = Math.min(159, raw.y + raw.h - 1 + TFT_TIME_RECT_MARGIN);
            const r = alignRectEven({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
            return { label: `ARC_${i}_${seg}`, rect: r, row: 0, sliceRows: 6, pxPerMs: SPI_PX_PER_MS_RECT };
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        if (this.maskDirty[i]) {
          this.maskDirty[i] = false;
          return { label: `MASK_${i}`, rect: alignRectEven(RECT_MASK[i]), row: 0, sliceRows: 6, pxPerMs: SPI_PX_PER_MS_RECT };
        }
      }
      return null;
    }

    // 按真实 6 MHz SPI 像素带宽推进 GRAM 逐行分片写入
    _pumpSpi(state, dtRealMs) {
      let timeLeftMs = Math.max(0, Math.min(60, dtRealMs || 16.67));
      let didTransfer = false;

      while (timeLeftMs > 0.05) {
        if (!this.activeJob) {
          this.activeJob = this._pickNextJob(state);
          if (!this.activeJob) break;
        }
        const job = this.activeJob;
        const r = job.rect;
        const rowsLeft = r.h - job.row;
        const stepRows = Math.min(rowsLeft, job.sliceRows);
        const slicePx = r.w * stepRows;
        const sliceCostMs = slicePx / job.pxPerMs;

        if (this.spiPixelBudget + timeLeftMs * job.pxPerMs >= slicePx) {
          const usedMs = Math.max(0, (slicePx - this.spiPixelBudget) / job.pxPerMs);
          timeLeftMs -= usedMs;
          this.spiPixelBudget = 0;

          // 将本片偶数行从 targetCanvas 刷入模拟 GRAM（模拟 0x2A/0x2B/0x2C 独立片选发送）
          this.gramCtx.drawImage(
            this.targetCanvas,
            r.x, r.y + job.row, r.w, stepRows,
            r.x, r.y + job.row, r.w, stepRows
          );
          job.row += stepRows;
          didTransfer = true;
          this.spiStats.jobLabel = job.label;
          if (job.row >= r.h) {
            this.activeJob = null;
          }
        } else {
          // 预算不足一整片：累积字节进度并按实际已传偶数行增量显示，肉眼呈现真实 6 MHz 扫描感
          const availPx = this.spiPixelBudget + timeLeftMs * job.pxPerMs;
          const partialRows = Math.min(rowsLeft, Math.floor(availPx / r.w) & 0xFE);
          if (partialRows >= 2) {
            this.gramCtx.drawImage(
              this.targetCanvas,
              r.x, r.y + job.row, r.w, partialRows,
              r.x, r.y + job.row, r.w, partialRows
            );
            job.row += partialRows;
            this.spiPixelBudget = availPx - partialRows * r.w;
            didTransfer = true;
            this.spiStats.jobLabel = job.label;
            if (job.row >= r.h) this.activeJob = null;
          } else {
            this.spiPixelBudget = availPx;
          }
          timeLeftMs = 0;
        }
      }

      this.spiStats.busy = !!(this.activeJob || didTransfer);
      if (!this.spiStats.busy) this.spiStats.jobLabel = 'IDLE';
    }

    render(state, dtRealMs) {
      const ctx = this.ctx;
      const dt = (dtRealMs === undefined) ? 16.67 : dtRealMs;

      ctx.save();
      ctx.clearRect(0, 0, 160, 160);

      // 外圆遮罩
      ctx.beginPath();
      ctx.arc(80, 80, 79, 0, Math.PI * 2);
      ctx.clip();

      if (!state.backlightOn) {
        this._resetSpiState();
        this.gramCtx.fillStyle = '#000000';
        this.gramCtx.fillRect(0, 0, 160, 160);
        ctx.fillStyle = '#030406';
        ctx.fillRect(0, 0, 160, 160);
        ctx.restore();
        this._blitMirror();
        return;
      }

      // 真实硬件 0~160ms：背光先亮但 0x29 尚未出图（50ms 后 6MHz SPI 已在后台静默刷首帧进 GRAM）
      if (!state.displayOn) {
        if ((state.tftInitElapsedMs || 0) >= TFT_SLEEP_OUT_GRAM_START_MS && state.pendingState) {
          this._renderTargetFrame(state.pendingState);
          if (!this.gramBootStarted) {
            this.gramBootStarted = true;
            this.prevState = cloneState(state.pendingState);
            this.fullDirty = true;
          }
          this._pumpSpi(state.pendingState, dt);
        }
        const grad = ctx.createRadialGradient(80, 76, 8, 80, 80, 82);
        grad.addColorStop(0, '#212a3b');
        grad.addColorStop(0.65, '#171e2c');
        grad.addColorStop(1, '#0e131d');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 160, 160);
        ctx.restore();
        this._blitMirror();
        return;
      }

      // 0x29 已开显：先渲染理想目标帧，再由 6 MHz SPI 分片引擎逐行同步到 GRAM
      this._renderTargetFrame(state);
      this._diffStateToDirty(state);
      this._pumpSpi(state, dt);

      ctx.drawImage(this.gramCanvas, 0, 0);
      ctx.restore();
      this._blitMirror();
    }

    _drawOffChargePage(ctx, state) {
      // 严格同步 bsp_tft.c Tft_RenderOffChargeRow & ui_battery.c UiBattery_OffChargeGetPixel：
      // 纯黑底色 0x0000 + 居中 64x48 大号白框绿格电池，无多余底部文字，未亮格纯黑透明
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 160, 160);

      const cx = 80, cy = 80;
      const w = 56, h = 36;
      const x = cx - 31, y = cy - 18;

      // 白框
      ctx.strokeStyle = COL_WHITE;
      ctx.lineWidth = 3;
      this._roundRect(ctx, x, y, w, h, 6);
      ctx.stroke();

      // 正极帽
      ctx.fillStyle = COL_WHITE;
      this._roundRect(ctx, x + w + 1, cy - 8, 5, 16, 2);
      ctx.fill();

      // 4 格绿色电量流水（未亮格为纯黑，不画灰色底槽）
      const cells = state.offChargeCells || 0;
      const pad = 5;
      const gap = 3.5;
      const cw = (w - pad * 2 - gap * 3) / 4;
      const ch = h - pad * 2;
      for (let i = 0; i < cells && i < 4; i++) {
        ctx.fillStyle = COL_GREEN;
        this._roundRect(ctx, x + pad + i * (cw + gap), y + pad, cw, ch, 1.8);
        ctx.fill();
      }
    }

    _drawOuterTimeArcs(ctx, state) {
      // 严格同步 ui_screen.c UiScreen_OuterRingPixel 四象限镜像对称（R=75.5, 17.7°弧 / 4.8°均匀间隙）：
      // 左上蓝与右上红从顶部(-90°)分别向左/右展开；左下黄与右下白从底部(+90°)分别向左/右展开
      const quadAngles = {
        [C.CH_BLUE]:    { start: -Math.PI / 2, dir: -1 }, // 左上: -90° -> -180° (与右上红镜像对称)
        [C.CH_RED]:     { start: -Math.PI / 2, dir:  1 }, // 右上: -90° -> 0°
        [C.CH_NIR_940]: { start:  Math.PI / 2, dir: -1 }, // 右下: +90° -> 0°
        [C.CH_YELLOW]:  { start:  Math.PI / 2, dir:  1 }  // 左下: +90° -> +180°
      };
      const r = 75.5;
      const segSpan = (Math.PI / 2) / 4;
      const gap = 0.042; // ~4.8 deg total gap between segments

      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';

      for (let ch = 0; ch < 4; ch++) {
        const qa = quadAngles[ch];
        const selected = ((state.selectedMask & (1 << ch)) !== 0) && (state.chState[ch] !== C.CH_FINISHED);
        const level = state.chTimeLevel[ch] || 0;

        for (let seg = 0; seg < 4; seg++) {
          const a0 = qa.start + qa.dir * (seg * segSpan + gap);
          const a1 = qa.start + qa.dir * ((seg + 1) * segSpan - gap);
          ctx.beginPath();
          ctx.arc(80, 80, r, Math.min(a0, a1), Math.max(a0, a1));
          ctx.strokeStyle = (selected && seg < level) ? COL_BRIGHT[ch] : COL_GRAY;
          ctx.stroke();
        }
      }
    }

    _drawCrosshair(ctx, editingCh) {
      // 基础暗灰十字线
      ctx.strokeStyle = COL_LINE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(80.5, 33); ctx.lineTo(80.5, 126);
      ctx.moveTo(22, 80.5); ctx.lineTo(138, 80.5);
      ctx.stroke();

      if (editingCh >= 4) return;

      // 编辑态对称白色渐变 + 光晕
      const vTop = (editingCh === C.CH_BLUE || editingCh === C.CH_RED);
      const hLeft = (editingCh === C.CH_BLUE || editingCh === C.CH_YELLOW);

      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,0.85)';
      ctx.shadowBlur = 4;
      ctx.lineWidth = 1.5;

      const gv = ctx.createLinearGradient(80, vTop ? 33 : 126, 80, 80);
      gv.addColorStop(0, 'rgba(255,255,255,0.05)');
      gv.addColorStop(1, 'rgba(255,255,255,0.95)');
      ctx.strokeStyle = gv;
      ctx.beginPath();
      ctx.moveTo(80.5, vTop ? 33 : 126);
      ctx.lineTo(80.5, 80.5);
      ctx.stroke();

      const gh = ctx.createLinearGradient(hLeft ? 22 : 138, 80, 80, 80);
      gh.addColorStop(0, 'rgba(255,255,255,0.05)');
      gh.addColorStop(1, 'rgba(255,255,255,0.95)');
      ctx.strokeStyle = gh;
      ctx.beginPath();
      ctx.moveTo(hLeft ? 22 : 138, 80.5);
      ctx.lineTo(80.5, 80.5);
      ctx.stroke();
      ctx.restore();
    }

    _drawQuadrantWidget(ctx, ch, state) {
      const { x: cx, y: cy } = QUAD_CENTER[ch];
      const selected = ((state.selectedMask & (1 << ch)) !== 0) && (state.chState[ch] !== C.CH_FINISHED);
      const intensity = state.chIntensity[ch] || 0;
      const col = selected ? COL_BRIGHT[ch] : COL_DIM[ch];

      // 严格同步 ui_screen.c:399-400 & ui_intensity_aa.h：四路始终显示 3x120° 等分强度槽（110° 弧 / 10° 间隙），未选时暗灰
      const ringR = 18.4;
      const deg = Math.PI / 180;
      const arcs = [
        [-145 * deg, -35 * deg],  // 1 档: 顶弧 (-90° ± 55°)
        [ -25 * deg,  85 * deg],  // 2 档: 右下弧 (+30° ± 55°)
        [  95 * deg, 205 * deg]   // 3 档: 左下弧 (+150° ± 55°)
      ];
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, arcs[s][0], arcs[s][1]);
        ctx.strokeStyle = (s < intensity) ? COL_WHITE : COL_GRAY;
        ctx.stroke();
      }

      // 正圆形面罩图标（严格对照 ui_mask_aa.h：纯线条正圆外框 + 双横椭圆眼眶 + 微笑弧线嘴，内部为纯背景色无色块填充）
      ctx.save();
      ctx.translate(cx, cy);

      // 正圆外框
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 13.0, 0, Math.PI * 2);
      ctx.stroke();

      // 左右横椭圆眼眶
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(-4.5, -2.0, 3.0, 1.7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4.5, -2.0, 3.0, 1.7, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 下方微笑弧线嘴
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2.2, 4.8, Math.PI * 0.23, Math.PI * 0.77);
      ctx.stroke();
      ctx.restore();
    }

    _drawDuration(ctx, seconds) {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      const txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      ctx.fillStyle = COL_WHITE;
      ctx.font = 'bold 14px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 80, 21);
    }

    _drawBattery(ctx, state) {
      const bx = 66, by = 131, bw = 26, bh = 13;

      // 治疗/老化禁充态：竖向双插脚朝上的黄色插头图标（对照官方说明图）
      if (state.chargingMode === 1) {
        ctx.fillStyle = COL_YELLOW;
        ctx.fillRect(76, 129, 2.2, 4.5); // 左插脚
        ctx.fillRect(81.8, 129, 2.2, 4.5); // 右插脚
        this._roundRect(ctx, 73.5, 133.5, 13, 6.5, 3);
        ctx.fill();
        ctx.fillRect(77.5, 139.5, 5, 2.5); // 尾部护套
        ctx.fillRect(79, 142, 2, 4.5); // 向下导线
        return;
      }

      const pct = state.batteryPct;
      const isChg = (state.chargingMode === 2);
      let frameCol = COL_WHITE;
      let fillCol = isChg ? COL_GREEN : COL_WHITE;
      if (state.batteryReady && !isChg) {
        // 严格同步 ui_battery.c UiBattery_FillColor()：<10% 红半格、10~20% 黄 1 格、21~34% 白 1 格、>=35% 白 2~4 格
        if (pct < 10) { frameCol = COL_RED; fillCol = COL_RED; }
        else if (pct <= 20) { frameCol = COL_YELLOW; fillCol = COL_YELLOW; }
      }

      // 外框与正极帽
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.6;
      this._roundRect(ctx, bx, by, bw, bh, 2.5);
      ctx.stroke();
      ctx.fillStyle = frameCol;
      ctx.fillRect(bx + bw + 1, by + 3.5, 2.5, 6);

      if (!state.batteryReady) {
        // 严格同步 ui_battery.c:84：首开建电 5 相流水 1→2→3→4→空 (phase 0..3 -> 1..4 格，phase 4 -> 0 格)
        const phase = state.batteryPct;
        const cells = (phase >= 4) ? 0 : (phase + 1);
        for (let i = 0; i < cells; i++) {
          ctx.fillStyle = COL_WHITE;
          ctx.fillRect(bx + 3 + i * 5.2, by + 3, 4, bh - 6);
        }
        return;
      }

      if (pct < 10) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(bx + 3, by + 3, 3, bh - 6);
      } else {
        const cells = (pct < 35) ? 1 : (pct < 55) ? 2 : (pct < 75) ? 3 : 4;
        ctx.fillStyle = fillCol;
        for (let i = 0; i < cells; i++) {
          ctx.fillRect(bx + 3 + i * 5.2, by + 3, 4, bh - 6);
        }
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    _blitMirror() {
      if (!this.mirrorCtx) return;
      this.mirrorCtx.clearRect(0, 0, 160, 160);
      this.mirrorCtx.drawImage(this.canvas, 0, 0);
    }
  }

  global.DLM_SIM = global.DLM_SIM || {};
  global.DLM_SIM.TftRenderer = TftRenderer;
})(window);

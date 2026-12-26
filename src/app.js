(function (global) {
  'use strict';

  const C = global.DLM_SIM.CONST;
  const FirmwareCore = global.DLM_SIM.FirmwareCore;
  const TftRenderer = global.DLM_SIM.TftRenderer;
  const Scene3D = global.DLM_SIM.Scene3D;

  function fmtSimClock(ms, withTenths) {
    const totalS = Math.floor(ms / 1000);
    const d = Math.floor(totalS / 86400);
    const h = Math.floor((totalS % 86400) / 3600);
    const m = Math.floor((totalS % 3600) / 60);
    const s = totalS % 60;
    const hms = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    const base = d > 0 ? `${d}d ${hms}` : hms;
    if (!withTenths) return base;
    const t = Math.floor((ms % 1000) / 100);
    return `${base}.${t}`;
  }

  function fmtMmSs(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function initApp() {
    if (typeof THREE === 'undefined') {
      document.getElementById('hud-hint').textContent = 'Three.js 加载失败，请确认网络连接后刷新页面。';
      return;
    }

    const logEl = document.getElementById('event-log');
    function appendLog(simMs, msg, level) {
      const div = document.createElement('div');
      div.className = 'log-item' + (level === 'warn' ? ' log-warn' : level === 'err' ? ' log-err' : level === 'ok' ? ' log-ok' : '');
      div.innerHTML = `<span class="log-time">[${fmtSimClock(simMs, false)}]</span>${msg}`;
      logEl.prepend(div);
      while (logEl.children.length > 80) logEl.removeChild(logEl.lastChild);
    }

    const fw = new FirmwareCore(appendLog);
    const tft = new TftRenderer(document.getElementById('tft-mirror'));

    // 按键长按管理器（默认按真实墙钟计时，避免高倍速下轻点误判长按）
    const activeHolds = new Map(); // keyName -> { startMs, longSent, thresholdMs }
    const holdIndicator = document.getElementById('hold-indicator');
    const holdLabel = document.getElementById('hold-label');
    const holdFill = document.getElementById('hold-fill');

    function nowKeyClock() {
      return fw.realKeyHold ? performance.now() : fw.simMs;
    }

    function pressKey(keyName) {
      if (activeHolds.has(keyName)) return;
      // 时间键与亮度键无长按，按下即响应（同步 bsp_key.c）
      if (keyName === 'time' || keyName === 'brightness') {
        fw.handleKeyEvent(keyName, 'short');
        activeHolds.set(keyName, { startMs: nowKeyClock(), longSent: true, thresholdMs: 0 });
        return;
      }
      const threshold = (keyName === 'aging_combo') ? 5000 : 2000;
      activeHolds.set(keyName, { startMs: nowKeyClock(), longSent: false, thresholdMs: threshold });
    }

    function releaseKey(keyName) {
      const rec = activeHolds.get(keyName);
      if (!rec) return;
      activeHolds.delete(keyName);
      if (!rec.longSent && keyName !== 'aging_combo') {
        fw.handleKeyEvent(keyName, 'short');
      }
      if (activeHolds.size === 0 || (activeHolds.size === 1 && activeHolds.has('_combo_done'))) {
        fw.notifyAllKeysReleased();
      }
    }

    function tickKeyHolds() {
      const now = nowKeyClock();
      let showProg = null;

      // 检测 590 + 940 同时长按 5 秒
      if (activeHolds.has('590') && activeHolds.has('940')) {
        const start = Math.max(activeHolds.get('590').startMs, activeHolds.get('940').startMs);
        const el = now - start;
        activeHolds.get('590').longSent = true;
        activeHolds.get('940').longSent = true;
        if (!activeHolds.has('_combo_done')) {
          showProg = { label: '590 + 940 老化组合键 (5s)...', pct: Math.min(100, (el / 5000) * 100) };
          if (el >= 5000) {
            activeHolds.set('_combo_done', { startMs: now, longSent: true, thresholdMs: 0 });
            fw.handleKeyEvent('aging_combo', 'long');
          }
        }
      } else {
        activeHolds.delete('_combo_done');
        for (const [k, rec] of activeHolds.entries()) {
          if (rec.longSent || rec.thresholdMs <= 0) continue;
          const el = now - rec.startMs;
          if (el >= 180) {
            const labelMap = {
              start: fw.ctx.state === C.ST_OFF ? '按住 S1 开机 (2s)...' : '按住 S1 关机 (2s)...',
              aging_combo: '模拟 590+940 老化组合键 (5s)...',
              '460': '按住 460 取消通道 (2s)...',
              '630': '按住 630 取消通道 (2s)...',
              '590': '按住 590 取消通道 (2s)...',
              '940': '按住 940 取消通道 (2s)...'
            };
            showProg = { label: labelMap[k] || `按住 ${k}...`, pct: Math.min(100, (el / rec.thresholdMs) * 100) };
          }
          if (el >= rec.thresholdMs) {
            rec.longSent = true;
            fw.handleKeyEvent(k, 'long');
          }
        }
      }

      if (showProg) {
        holdIndicator.classList.remove('hidden');
        holdLabel.textContent = showProg.label;
        holdFill.style.width = `${showProg.pct.toFixed(0)}%`;
      } else {
        holdIndicator.classList.add('hidden');
      }
    }

    const scene3d = new Scene3D(
      document.getElementById('three-canvas'),
      tft.canvas,
      (k) => pressKey(k),
      (k) => releaseKey(k)
    );

    // 绑定右上角快捷按键（支持短按与长按）
    document.querySelectorAll('.qbtn[data-key]').forEach(btn => {
      const key = btn.dataset.key;
      const down = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        scene3d.setButtonVisualPressed(key, true);
        pressKey(key);
      };
      const up = () => {
        if (!btn.classList.contains('pressed')) return;
        btn.classList.remove('pressed');
        scene3d.setButtonVisualPressed(key, false);
        releaseKey(key);
      };
      btn.addEventListener('pointerdown', down);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      window.addEventListener('blur', up);
    });

    const btnBarAging = document.getElementById('btn-bar-aging');
    const agingHoldBtns = [document.getElementById('btn-aging-combo'), btnBarAging].filter(Boolean);
    agingHoldBtns.forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        scene3d.setButtonVisualPressed('590', true);
        scene3d.setButtonVisualPressed('940', true);
        pressKey('aging_combo');
      });
    });
    const releaseAgingBtns = () => {
      let anyPressed = false;
      agingHoldBtns.forEach(btn => {
        if (btn.classList.contains('pressed')) {
          btn.classList.remove('pressed');
          anyPressed = true;
        }
      });
      if (!anyPressed) return;
      scene3d.setButtonVisualPressed('590', false);
      scene3d.setButtonVisualPressed('940', false);
      releaseKey('aging_combo');
    };
    window.addEventListener('pointerup', releaseAgingBtns);
    window.addEventListener('pointercancel', releaseAgingBtns);
    window.addEventListener('blur', releaseAgingBtns);

    // 视角预设按钮
    document.querySelectorAll('.bar-btn[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.bar-btn[data-cam]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        scene3d.setCameraPreset(btn.dataset.cam);
      });
    });

    // 硬件快捷开关（底部栏 + 右侧面板 + 3D 顶部插头三处同步）
    const btnUsb = document.getElementById('btn-toggle-usb');
    const btnPanelUsb = document.getElementById('btn-panel-usb');
    function toggleUsb() {
      const next = !fw.usbConnected;
      fw.setUsbConnected(next);
      scene3d.setUsbConnected(next);
      btnUsb.classList.toggle('active', next);
      btnUsb.textContent = next ? '拔 Type-C' : '插 Type-C';
      if (btnPanelUsb) {
        btnPanelUsb.classList.toggle('primary', next);
        btnPanelUsb.textContent = next ? '拔出 Type-C 充电' : '插入 Type-C 充电';
      }
    }
    btnUsb.addEventListener('click', toggleUsb);
    if (btnPanelUsb) btnPanelUsb.addEventListener('click', toggleUsb);

    const btnLamp = document.getElementById('btn-toggle-lamp');
    const btnPanelLamp = document.getElementById('btn-panel-lamp');
    function toggleLamp() {
      const next = !fw.lampConnected;
      fw.setLampConnected(next);
      scene3d.setLampConnected(next);
      btnLamp.classList.toggle('active', next);
      btnLamp.textContent = next ? '拔面罩USB' : '插面罩USB';
      if (btnPanelLamp) {
        btnPanelLamp.classList.toggle('primary', next);
        btnPanelLamp.classList.toggle('danger', !next);
        btnPanelLamp.textContent = next ? '拔掉面罩 USB (Plug-DT)' : '插上面罩 USB (Plug-DT)';
      }
    }
    btnLamp.addEventListener('click', toggleLamp);
    if (btnPanelLamp) btnPanelLamp.addEventListener('click', toggleLamp);
    scene3d.onLampPlugClick = toggleLamp;

    const btnXray = document.getElementById('btn-toggle-xray');
    btnXray.addEventListener('click', () => {
      const next = !scene3d.xrayShell;
      scene3d.setXrayShell(next);
      btnXray.classList.toggle('active', next);
    });

    const appRoot = document.getElementById('app');
    const viewportWrap = document.getElementById('viewport-wrap');
    const tftMirrorCard = document.querySelector('.tft-mirror-card');
    const quickPadEl = document.querySelector('.quick-pad');
    const bottomBarEl = document.querySelector('.hud-bottom-bar');
    const mobileDockEl = document.getElementById('mobile-dock');
    const hudHintEl = document.getElementById('hud-hint');
    const sidePanel = document.getElementById('side-panel');
    const btnPanel = document.getElementById('btn-toggle-panel');
    const btnMobilePanelClose = document.getElementById('btn-mobile-panel-close');
    const mobileMql = window.matchMedia('(max-width: 900px)');
    let lastIsMobile = null;

    function setPanelCollapsed(collapsed) {
      sidePanel.classList.toggle('collapsed', collapsed);
      btnPanel.textContent = collapsed ? '展开面板' : '收起面板';
      appRoot.classList.toggle('mobile-panel-open', mobileMql.matches && !collapsed);
      requestAnimationFrame(() => scene3d._onResize());
      setTimeout(() => scene3d._onResize(), 220);
    }

    function syncResponsiveLayout() {
      const isMobile = mobileMql.matches;
      if (isMobile === lastIsMobile) {
        scene3d._onResize();
        return;
      }
      lastIsMobile = isMobile;
      if (isMobile) {
        if (mobileDockEl && quickPadEl && bottomBarEl) {
          mobileDockEl.appendChild(quickPadEl);
          mobileDockEl.appendChild(bottomBarEl);
        }
        if (hudHintEl) hudHintEl.textContent = '单指旋转 · 双指缩放/平移\n长按 S1 2 秒开机';
        // 手机端默认收起工程面板，先展示 3D 视口 + 底部 4×4 大按键操作区
        setPanelCollapsed(true);
      } else {
        if (tftMirrorCard && quickPadEl) tftMirrorCard.appendChild(quickPadEl);
        if (viewportWrap && bottomBarEl) viewportWrap.appendChild(bottomBarEl);
        if (hudHintEl) hudHintEl.textContent = '左键旋转 · 右键平移 · 滚轮缩放 · 直接点击 3D 手控器按键操作（长按 S1 2 秒开机）';
        setPanelCollapsed(false);
      }
    }

    btnPanel.addEventListener('click', () => {
      setPanelCollapsed(!sidePanel.classList.contains('collapsed'));
    });
    if (btnMobilePanelClose) {
      btnMobilePanelClose.addEventListener('click', () => setPanelCollapsed(true));
    }
    if (mobileMql.addEventListener) mobileMql.addEventListener('change', syncResponsiveLayout);
    else if (mobileMql.addListener) mobileMql.addListener(syncResponsiveLayout);
    window.addEventListener('orientationchange', () => setTimeout(() => scene3d._onResize(), 160));
    syncResponsiveLayout();

    // 防止移动端长按快捷按钮时弹出系统右键菜单
    document.querySelectorAll('.qbtn, .bar-btn').forEach(el => {
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // 虚拟时间与倍率控制
    const btnPlayPause = document.getElementById('btn-play-pause');
    const speedInput = document.getElementById('speed-input');
    const speedSlider = document.getElementById('speed-slider');

    function setSpeed(val) {
      const clamped = Math.max(0.1, Math.min(10000, Number(val) || 1));
      fw.speed = clamped;
      speedInput.value = clamped >= 10 ? Math.round(clamped) : Number(clamped.toFixed(1));
      speedSlider.value = Math.max(0, Math.min(4, Math.log10(Math.max(1, clamped)))).toFixed(2);
      document.getElementById('hud-speed').textContent = `${speedInput.value}×`;
      document.querySelectorAll('.spd-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.speed) === clamped);
      });
    }

    document.querySelectorAll('.spd-btn').forEach(b => {
      b.addEventListener('click', () => setSpeed(Number(b.dataset.speed)));
    });
    speedInput.addEventListener('change', () => setSpeed(speedInput.value));
    speedSlider.addEventListener('input', () => {
      const v = Math.pow(10, Number(speedSlider.value));
      setSpeed(v >= 10 ? Math.round(v) : Number(v.toFixed(1)));
    });

    btnPlayPause.addEventListener('click', () => {
      fw.paused = !fw.paused;
      btnPlayPause.textContent = fw.paused ? '继续' : '暂停';
    });
    document.getElementById('btn-step-1s').addEventListener('click', () => fw.stepManualMs(1000));
    document.getElementById('btn-step-60s').addEventListener('click', () => fw.stepManualMs(60000));
    document.getElementById('btn-step-10m').addEventListener('click', () => fw.stepManualMs(600000));
    const btnStep1d = document.getElementById('btn-step-1d');
    const btnStep30d = document.getElementById('btn-step-30d');
    if (btnStep1d) btnStep1d.addEventListener('click', () => fw.stepManualMs(86400000));
    if (btnStep30d) btnStep30d.addEventListener('click', () => fw.stepManualMs(30 * 86400000));

    document.getElementById('chk-real-key-hold').addEventListener('change', (e) => {
      fw.realKeyHold = e.target.checked;
    });

    // 电池设定、无限电量开关与点击 Vbat 原地编辑
    const socSlider = document.getElementById('bat-soc-slider');
    const socVal = document.getElementById('bat-soc-val');
    socSlider.value = Math.round(fw.trueSoc);
    socVal.textContent = `${Math.round(fw.trueSoc)}%`;
    socSlider.addEventListener('input', () => { socVal.textContent = `${socSlider.value}%`; });
    document.getElementById('btn-apply-soc').addEventListener('click', () => fw.setTrueSoc(Number(socSlider.value)));

    const btnInfiniteBat = document.getElementById('btn-infinite-bat');
    btnInfiniteBat.addEventListener('click', () => {
      const next = !fw.infiniteBattery;
      fw.setInfiniteBattery(next);
      btnInfiniteBat.classList.toggle('primary', next);
      if (next) { socSlider.value = 100; socVal.textContent = '100%'; }
    });

    // 硬件板卡 ADC/VBG 个体离散切换
    const selHwProfile = document.getElementById('sel-hw-profile');
    const btnRerollHw = document.getElementById('btn-reroll-hw');
    function syncHwProfileUi() {
      if (!selHwProfile) return;
      selHwProfile.value = fw.hwProfile.mode;
      if (btnRerollHw) btnRerollHw.classList.toggle('hidden', fw.hwProfile.mode !== 'random_lot');
    }
    syncHwProfileUi();
    if (selHwProfile) {
      selHwProfile.addEventListener('change', () => {
        fw.setHwProfileMode(selHwProfile.value, selHwProfile.value === 'random_lot');
        syncHwProfileUi();
      });
    }
    if (btnRerollHw) {
      btnRerollHw.addEventListener('click', () => {
        fw.setHwProfileMode('random_lot', true);
        syncHwProfileUi();
      });
    }

    const kvVbat = document.getElementById('kv-vbat');
    const valVbatEl = document.getElementById('val-vbat');
    const inputVbat = document.getElementById('input-vbat');
    let editingVbat = false;
    function finishVbatEdit(commit) {
      if (!editingVbat) return;
      editingVbat = false;
      inputVbat.classList.add('hidden');
      valVbatEl.classList.remove('hidden');
      if (!commit) return;
      const raw = inputVbat.value.trim();
      if (raw === '') {
        fw.clearManualVoltage();
        return;
      }
      let num = Number(raw);
      if (!Number.isFinite(num) || num <= 0) return;
      // 智能识别 V（如 3.15）与 mV（如 3150），直接调整电压并同步电量滑块（不锁定）
      if (num < 10) num = num * 1000;
      fw.setManualVoltageMv(num);
      socSlider.value = Math.round(fw.trueSoc);
      socVal.textContent = `${Math.round(fw.trueSoc)}%`;
    }
    kvVbat.addEventListener('click', (e) => {
      if (e.target === inputVbat || editingVbat) return;
      editingVbat = true;
      inputVbat.value = String(fw.batVbatMv);
      valVbatEl.classList.add('hidden');
      inputVbat.classList.remove('hidden');
      inputVbat.focus();
      inputVbat.select();
    });
    inputVbat.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finishVbatEdit(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finishVbatEdit(false); }
    });
    inputVbat.addEventListener('blur', () => finishVbatEdit(true));

    // Flash 控制
    document.getElementById('btn-erase-nvm').addEventListener('click', () => fw.eraseNvmFactory());
    document.getElementById('btn-cold-reset').addEventListener('click', () => fw.coldReset());
    document.getElementById('btn-clear-log').addEventListener('click', () => { logEl.innerHTML = ''; });

    // 键盘快捷键（Space=S1, 1=460, 2=630, 3=590, 4=940, T=时间, B=亮度）
    const kbMap = { Space: 'start', Digit1: '460', Digit2: '630', Digit3: '590', Digit4: '940', KeyT: 'time', KeyB: 'brightness' };
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.repeat) return;
      const k = kbMap[e.code];
      if (!k) return;
      e.preventDefault();
      scene3d.setButtonVisualPressed(k, true);
      pressKey(k);
    });
    window.addEventListener('keyup', (e) => {
      const k = kbMap[e.code];
      if (!k) return;
      scene3d.setButtonVisualPressed(k, false);
      releaseKey(k);
    });
    window.addEventListener('blur', () => {
      for (const k of Array.from(activeHolds.keys())) {
        if (k === '_combo_done') { activeHolds.delete(k); continue; }
        scene3d.setButtonVisualPressed(k, false);
        activeHolds.delete(k);
      }
      fw.notifyAllKeysReleased();
      holdIndicator.classList.add('hidden');
    });

    // 遥测 UI 刷新（~12 Hz）
    const uiRefs = {
      ledDot: document.getElementById('hud-led-dot'),
      hudState: document.getElementById('hud-state'),
      hudClock: document.getElementById('hud-clock'),
      hudBat: document.getElementById('hud-bat'),
      hudTftPage: document.getElementById('hud-tft-page'),
      panelTime: document.getElementById('panel-sim-time'),
      chgStage: document.getElementById('panel-chg-stage'),
      fwPct: document.getElementById('val-fw-pct'),
      trueSoc: document.getElementById('val-true-soc'),
      vbat: document.getElementById('val-vbat'),
      vadc: document.getElementById('val-vadc'),
      kvVadc: document.getElementById('kv-vadc'),
      vdd: document.getElementById('val-vdd'),
      current: document.getElementById('val-current'),
      lampDt: document.getElementById('val-lamp-dt'),
      q7: document.getElementById('val-q7'),
      led1Mode: document.getElementById('val-led1-mode'),
      agingInfo: document.getElementById('aging-info'),
      nvmSlot: document.getElementById('val-nvm-slot'),
      nvmPct: document.getElementById('val-nvm-pct'),
      nvmSeq: document.getElementById('val-nvm-seq')
    };

    function updateTelemetry(screenState) {
      uiRefs.ledDot.classList.toggle('on', fw.led1Visible);
      uiRefs.hudState.textContent = C.STATE_NAMES[fw.ctx.state] || 'UNKNOWN';
      uiRefs.hudClock.textContent = fmtSimClock(fw.simMs, false);
      uiRefs.panelTime.textContent = fmtSimClock(fw.simMs, true);
      uiRefs.hudBat.textContent = fw.batReady ? `BAT ${fw.batPct}%` : 'BAT 建电中...';
      uiRefs.hudTftPage.textContent = screenState.page === 'TFT_INIT' ? 'TFT_INIT' : screenState.page;

      // 充电阶段徽章
      uiRefs.chgStage.className = 'badge';
      if (!fw.usbConnected) {
        uiRefs.chgStage.textContent = '未接电';
      } else if (fw.initOcvHoldoff) {
        uiRefs.chgStage.textContent = 'OCV 静置采集中 (Q7=0)';
        uiRefs.chgStage.classList.add('inhibit');
      } else if (fw.chargeInhibit) {
        uiRefs.chgStage.textContent = '治疗禁充 (VBUS直供)';
        uiRefs.chgStage.classList.add('inhibit');
      } else if (fw.p37Full) {
        uiRefs.chgStage.textContent = '已充满 (P37=0 5s确认)';
        uiRefs.chgStage.classList.add('charging');
      } else if (fw.p37FullConfirmMs > 0) {
        uiRefs.chgStage.textContent = `满充防抖 ${(fw.p37FullConfirmMs / 1000).toFixed(1)}s/5s`;
        uiRefs.chgStage.classList.add('charging');
      } else {
        uiRefs.chgStage.textContent =
          fw.chargePhase === 'TRICKLE' ? '涓流预充中 (<3.0V)' :
          fw.chargePhase === 'CV' ? 'CV 恒压收尾中 (4.20V)' :
          'CC 恒流充电中 (1.73A)';
        uiRefs.chgStage.classList.add('charging');
      }

      uiRefs.fwPct.textContent = fw.batReady ? `${fw.batPct}%` : '采集中...';
      uiRefs.trueSoc.textContent = fw.infiniteBattery ? '∞ (100%)' : `${fw.trueSoc.toFixed(2)}%`;
      kvVbat.classList.remove('manual');
      if (!editingVbat) {
        uiRefs.vbat.textContent = `${fw.batVbatMv} mV`;
      }
      if (uiRefs.vadc) {
        const diffMv = fw.batAdcMv - fw.batVbatMv;
        const diffTag = diffMv === 0 ? '±0' : (diffMv > 0 ? `+${diffMv}` : `${diffMv}`);
        uiRefs.vadc.textContent = `${fw.batAdcMv} mV (${diffTag})`;
        if (uiRefs.kvVadc) {
          const p = fw.hwProfile;
          uiRefs.kvVadc.title = `${p.label} | 真实 VBG=${p.vbgRealMv}mV (固件762mV) | 分压比=${p.dividerReal.toFixed(4)} (固件2.0850)`;
        }
      }
      if (uiRefs.vdd) {
        uiRefs.vdd.textContent = `${fw.mcuVddMv} mV`;
      }
      if (fw.chargeActive) {
        const phaseTag = fw.p37Full ? '满充'
          : (fw.chargePhase === 'FULL' ? '停充检测'
          : (fw.chargePhase === 'TRICKLE' ? '涓流'
          : (fw.chargePhase === 'CV' ? 'CV' : 'CC')));
        uiRefs.current.textContent = fw.chargeCurrentMa > 0
          ? `+${fw.chargeCurrentMa} mA (${phaseTag})`
          : `0 mA (${phaseTag})`;
      } else if (fw.usbConnected && fw.therapyActive) {
        uiRefs.current.textContent = `VBUS直供 (${fw.currentMa} mA)`;
      } else if (fw.ctx.state === C.ST_OFF) {
        uiRefs.current.textContent = fw.usbConnected
          ? '0 mA (VBUS供电)'
          : `-${C.STOP_QUIESCENT_UA}µA (+${C.CELL_SELF_DISCHARGE_UA}µA自放)`;
      } else {
        uiRefs.current.textContent = `-${Number(fw.currentMa).toFixed(fw.currentMa < 100 ? 1 : 0)} mA`;
      }
      if (uiRefs.lampDt) {
        uiRefs.lampDt.textContent = fw.lampConnected ? '已插入 (低有效)' : '已拔出 (高电平)';
        uiRefs.lampDt.style.color = fw.lampConnected ? '#4ade80' : '#f87171';
      }
      uiRefs.q7.textContent = fw.initOcvHoldoff ? '暂闭 (OCV采样)' : (fw.chargeActive ? '导通 (P40=1)' : '关闭 (P40=0)');

      const ledNames = ['灭', '常亮', '慢闪 2Hz', '快闪 5Hz'];
      uiRefs.led1Mode.textContent = `LED1: ${ledNames[fw.led1Mode]}`;

      for (let i = 0; i < 4; i++) {
        const pct = (fw.pwmTargets[i] / 10).toFixed(1);
        document.getElementById(`pwm-bar-${i}`).style.width = `${Math.min(100, fw.pwmTargets[i] / 10)}%`;
        const ch = fw.ctx.ch[i];
        const rem = (fw.ctx.state === C.ST_RUNNING || fw.ctx.state === C.ST_PAUSED) && (fw.ctx.selected_mask & (1 << i))
          ? fmtMmSs(ch.remaining_s)
          : ((fw.ctx.selected_mask & (1 << i)) ? `${ch.config.duration_min}m/${ch.config.intensity}档` : '--');
        document.getElementById(`pwm-txt-${i}`).textContent = `${pct}% · ${rem}`;
      }

      const inAging = (fw.ctx.state === C.ST_AGING);
      if (btnBarAging) {
        btnBarAging.classList.toggle('active', inAging);
        btnBarAging.textContent = inAging ? '退出老化(按住5s)' : '老化模式(按住5s)';
      }
      if (inAging) {
        uiRefs.agingInfo.classList.remove('hidden');
        const stg = C.AGING_STAGE_NAMES[fw.ctx.aging_stage];
        const phase = fw.ctx.aging_paused ? '拔灯暂停(短按S1恢复)' : (fw.ctx.aging_resting ? '3min 冷却中' : '30min 老化亮灯');
        uiRefs.agingInfo.textContent = `老化段 ${fw.ctx.aging_stage + 1}/5 [${stg}] · ${phase} · 剩余 ${fmtMmSs(fw.ctx.aging_remaining_s)} · 累计 ${fmtSimClock(fw.ctx.aging_total_s * 1000, false)}/48h`;
      } else {
        uiRefs.agingInfo.classList.add('hidden');
      }

      uiRefs.nvmSlot.textContent = fw.nvm.slot < 0 ? '空' : `Slot ${fw.nvm.slot ? 'B' : 'A'}`;
      uiRefs.nvmPct.textContent = fw.nvm.savedBatteryPct <= 100 ? `${fw.nvm.savedBatteryPct}%` : '无 (0xFF)';
      uiRefs.nvmSeq.textContent = String(fw.nvm.seq);
    }

    appendLog(0, '仿真器就绪：当前处于 ST_OFF，长按手控器中央 S1 键 2 秒开机，或点击“插 Type-C”测试关机充电。', 'ok');

    // 主循环
    let lastTs = performance.now();
    let uiAcc = 0;
    function loop(ts) {
      const dt = Math.min(50, Math.max(0, ts - lastTs));
      lastTs = ts;

      tickKeyHolds();
      fw.step(dt);
      const screenState = fw.getScreenState();
      tft.render(screenState, dt);
      scene3d.syncFirmware(fw, screenState);
      scene3d.renderFrame();

      uiAcc += dt;
      if (uiAcc >= 80) {
        uiAcc = 0;
        updateTelemetry(screenState);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', initApp);
})(window);

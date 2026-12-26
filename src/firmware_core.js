(function (global) {
  'use strict';

  const CH_YELLOW = 0;   // 590nm
  const CH_RED = 1;      // 630nm
  const CH_BLUE = 2;     // 460nm
  const CH_NIR_940 = 3;  // 940nm (原理图 K7/S7)
  const CH_COUNT = 4;
  const CH_NONE = 4;

  const CH_DISABLED = 0;
  const CH_SELECTED = 1;
  const CH_ACTIVE = 2;
  const CH_FINISHED = 3;

  const ST_OFF = 0;
  const ST_BOOT = 1;
  const ST_STANDBY = 2;
  const ST_RUNNING = 3;
  const ST_PAUSED = 4;
  const ST_COMPLETE = 5;
  const ST_AGING = 6;
  const ST_FAULT = 7;
  const ST_SHUTDOWN = 8;

  const STATE_NAMES = [
    'ST_OFF · 关机',
    'ST_BOOT · 启动',
    'ST_STANDBY · 待机',
    'ST_RUNNING · 治疗中',
    'ST_PAUSED · 已暂停',
    'ST_COMPLETE · 治疗完成',
    'ST_AGING · 老化模式',
    'ST_FAULT · 故障',
    'ST_SHUTDOWN · 关机中'
  ];

  const UI_AGING_SCREEN_NONE = 0;
  const UI_AGING_SCREEN_NORMAL = 1;
  const UI_AGING_SCREEN_YELLOW = 2;
  const UI_AGING_SCREEN_BLUE = 3;
  const UI_AGING_SCREEN_RED = 4;
  const UI_AGING_SCREEN_WHITE = 5;

  const IND_MODE_OFF = 0;
  const IND_MODE_ON = 1;
  const IND_MODE_BLINK = 2;
  const IND_MODE_FAST_BLINK = 3;

  const STANDBY_TIMEOUT_MS = 180000;
  const UNPLUG_TIMEOUT_MS = 60000;
  const COMPLETE_TIMEOUT_MS = 60000;
  const ZERO_BATTERY_SHUTDOWN_MS = 5000;
  const OFF_CHARGE_SCREEN_MS = 10000;
  const CONFIG_SAVE_DELAY_MS = 1000;

  // 硬件上电与防抖时序常量 (严格同步 bsp_tft.c / app_ui.c / bsp_power.c V1.1)
  const TFT_RESET_LOW_MS = 5;
  const TFT_RESET_WAIT_MS = 35;
  const TFT_SLEEP_OUT_GRAM_MS = 10;
  const TFT_SLEEP_OUT_MS = 120;
  const TFT_DISPLAY_ON_MS = TFT_RESET_LOW_MS + TFT_RESET_WAIT_MS + TFT_SLEEP_OUT_MS; // 160 ms (背光先亮 -> 0x29出图)
  const UI_CHARGE_LED1_BOOT_DELAY_MS = 500;   // 开机 500 ms 内屏蔽充电 LED1 闪烁
  const ADC_START_DELAY_MS = 250;             // 开机/拔电 ADC 启动静置 250 ms (50 * 5ms)
  const ADC_BOOT_MEDIAN_SAMPLE_MS = 480;      // 3组 × 32点 × 5ms 中位数采样窗口
  const ADC_INIT_OCV_DELAY_MS = 200;          // 空白机首次插电暂闭 Q7 静置 200 ms (40 * 5ms)
  const ADC_INIT_OCV_SAMPLE_MS = 160;         // 单组 32点 × 5ms 零电流 OCV 采样窗口
  const BATTERY_INIT_OCV_TIMEOUT_MS = 3500;   // 空白机首次插电 OCV 超时兜底 3.5 s
  const CHARGE_FULL_CONFIRM_MS = 5000;        // P37 连续低电平 5 秒防抖 (1000 * 5ms)
  const BATTERY_THERAPY_SETTLE_MS = 5000;     // 开灯后 5 秒带载稳压窗口（跳过低压计时）
  const ADC_STABLE_DELAY_MS = 5000;           // 停灯/开始充电后 5 秒静置窗口
  const COMPLETE_KEY_RELEASE_TIMEOUT_MS = 2000; // 治疗完成态按键复位防连发超时

  // 电源与充放电常量 (严格同步 bsp_power.c V1.1)
  const BATTERY_FULL_MV = 4150;
  const BATTERY_CHARGE_FULL_MIN_MV = 4000;
  const BATTERY_SHUTDOWN_MV = 3200;
  const BATTERY_ZERO_UNLOCK_MV = 3600;
  const BATTERY_LOW_WARN_MS = 8000;
  const BATTERY_SHUTDOWN_CONFIRM_MS = 15000;
  const BATTERY_CHARGE_CV_START_PCT = 80;
  const BATTERY_CHARGE_CC_MS_PER_PCT = 108000; // 108 s / 1%
  const BATTERY_CHARGE_CV_MS_PER_PCT = 300000; // 300 s / 1%
  const BATTERY_THERAPY_MAS_PER_PCT = 162000;   // 4500 mAh / 100 * 3600
  const BATTERY_REBASE_COOLDOWN_MS = 60000;
  const BATTERY_REBASE_DEADBAND_PCT = 10;
  const BATTERY_REBASE_STEP_SECONDS = 60;
  const STORE_BATTERY_CHECKPOINT_DELTA = 5;
  const STORE_BATTERY_CHECKPOINT_MIN_MV = 2900;
  const STORE_BATTERY_LOW_WARN_PCT = 10;

  const OCV_MV = [3300, 3500, 3600, 3700, 3800, 3900, 3970, 4080, BATTERY_FULL_MV];
  const OCV_PCT = [0, 5, 14, 25, 40, 60, 75, 90, 100];

  // app_therapy.c V1.1 占空比与 15 种组合混光权重表
  const THERAPY_DUTY = [
    [550, 700, 850],
    [550, 700, 850],
    [550, 700, 850],
    [550, 700, 850]
  ];
  const COMBINED_DUTY_TOTAL = [
    [800, 900, 1000],
    [900, 1000, 1100],
    [1000, 1100, 1200]
  ];
  const COLOR_MIX_WEIGHT = [
    [0, 0, 0, 0],
    [1000, 0, 0, 0],
    [0, 1000, 0, 0],
    [600, 400, 0, 0],
    [0, 0, 1000, 0],
    [500, 0, 500, 0],
    [0, 800, 200, 0],
    [300, 200, 500, 0],
    [0, 0, 0, 1000],
    [750, 0, 0, 250],
    [0, 750, 0, 250],
    [450, 300, 0, 250],
    [0, 0, 750, 250],
    [375, 0, 375, 250],
    [0, 600, 150, 250],
    [225, 150, 375, 250]
  ];
  const THERAPY_SYSTEM_CURRENT_MA = 28;
  const THERAPY_NOMINAL_VBAT_MV = 3700;
  const THERAPY_FULL_MA = [1171, 1125, 1666, 663];
  const THERAPY_MULTI_SCALE_PCT = [100, 96, 92, 88];

  const AGING_STAGE_MASK = [1 << CH_YELLOW, 1 << CH_RED, 1 << CH_BLUE, 1 << CH_NIR_940, 0x0F];
  const AGING_STAGE_NAMES = ['590nm 黄光', '630nm 红光', '460nm 蓝光', '940nm 红外', '四路全开'];
  const AGING_RUN_SECONDS = 1800;
  const AGING_REST_SECONDS = 180;
  const AGING_MAX_TOTAL_SECONDS = 48 * 3600;
  const NVM_KEY = 'dlm2601_mk120_v11_nvm';
  const CELL_KEY = 'dlm2601_mk120_v11_cell';
  const HW_KEY = 'dlm2601_mk120_v11_hw';
  // 固件侧 ADC/VBG 固定标定常量（严格同步 service_store.c / bsp_power.c V1.1）
  const FW_ADC_FULL_SCALE = 4095;
  const FW_VBG_MV = 762;            // STORE_DEFAULT_VBG_MV (1号样机标定值)
  const FW_DIVIDER_NUM = 2085;      // STORE_DEFAULT_DIVIDER_NUM
  const FW_DIVIDER_DEN = 1000;      // STORE_DEFAULT_DIVIDER_DEN
  const ADC_VBG_SAMPLES = 10;       // VBG 10点去极值取8点均值
  const ADC_BAT_SAMPLES = 32;       // AN9 32点去极值取30点均值
  const ADC_BOOT_GROUPS = 3;        // 首次建电3组取中位数
  const ADC_BOOT_MAX_SPREAD_MV = 20;
  const ADC_BOOT_MAX_RETRIES = 2;
  const ADC_VDD_MIN_MV = 2500;
  const ADC_VDD_MAX_MV = 3600;
  const ADC_VDD_REFRESH_MS = 60000; // 静置每60s复核一次VDD
  // 真实 1S2P 18650 电芯物理 OCV 曲线（实测可用容量 4505 mAh @ 100%→3.20V，与固件 4500 mAh 标定一致）
  const REAL_CELL_OCV_MV = [3300, 3500, 3600, 3700, 3800, 3900, 3970, 4080, 4195];
  // 真实电芯可用容量相对固件 4500 mAh 的比例（实测 7 轮 207.5 min ≈ 4505 mAh，留有余量不虚标）
  const REAL_CELL_CAPACITY_SCALE = 4505 / 4500;
  // IP2332 实板充电参数 (原理图 U7=IP2332, R45=2K → I_CC = 0.35 + 2.75/2.0 = 1.725 A；数据手册 V1.03 §9/§10.3/§10.5)
  const IP2332_ICC_MA = 1725;        // 恒流充电电流 (R45=2K)
  const IP2332_ITK_MA = 345;         // 涓流充电电流 (1/5 I_CC，Vbat < 3.00V)
  const IP2332_VTK_MV = 3000;        // 涓流转恒流阈值电压
  const IP2332_VCV_MV = 4200;        // 恒压充电电压 (4.20V)
  const IP2332_VSV_MV = 4150;        // 充满停充检测电压
  const IP2332_VRC_MV = 4100;        // 充满后回充阈值电压
  const IP2332_ISTOP_MA = 173;       // 充满停充检测电流 (~1/10 I_CC)
  const REAL_CHARGE_CAP_MAH = 5450;  // 0%→100% 充入等效容量（1.725A 恒流 ~145min + 4.20V 恒压渐降 ~100min ≈ 245~255min）
  // 真实板级与电芯静态功耗（实板开机待机 25.44 mA；实测 STOP 休眠电路 10.2 uA + 1S2P 18650 月自放 2% ≈ 125 uA）
  const STANDBY_CURRENT_MA = 25.44;
  const STOP_QUIESCENT_UA = 10.2;
  const CELL_SELF_DISCHARGE_UA = 125;
  const STOP_TOTAL_MA = (STOP_QUIESCENT_UA + CELL_SELF_DISCHARGE_UA) / 1000; // 0.1352 mA (~2.16%/月)

  // 1S2P 18650 + 保护板/线束 二阶 RC Thevenin 电化学极化与弛豫模型（还原关灯/停充后真实慢恢复曲线）：
  // - R0 = 65 mΩ：中高电量段回路欧姆内阻（电芯 + 保护板双 MOS + 接插件/走线），停流瞬间立刻回弹/回落
  // - R1 = 32 mΩ, τ1 = 45 s：快极化（电荷转移/双电层），停流后 1~3 分钟恢复大半
  // - R2 = 38 mΩ, τ2 = 1200 s (20 min)：慢极化（浓差扩散），停流后需 15~60 分钟才完全回归静置 OCV
  // - 低电量末端 (SOC < 20%) 放电内阻与浓差极化平滑陡增，使带载 3.20V 关机后空载回弹至 ~3.50V（与实物实测一致）
  const CELL_R0_OHM = 0.065;
  const CELL_R1_OHM = 0.032;
  const CELL_TAU1_S = 45;
  const CELL_R2_OHM = 0.038;
  const CELL_TAU2_S = 1200;
  const CELL_LOW_SOC_KNEE_PCT = 20;

  function chMask(ch) { return 1 << ch; }

  function voltageToPct(mv) {
    if (mv <= OCV_MV[0]) return 0;
    if (mv >= OCV_MV[8]) return 100;
    for (let i = 0; i < 8; i++) {
      if (mv < OCV_MV[i + 1]) {
        const lowMv = OCV_MV[i], highMv = OCV_MV[i + 1];
        const lowPct = OCV_PCT[i], highPct = OCV_PCT[i + 1];
        return lowPct + Math.floor(((mv - lowMv) * (highPct - lowPct)) / (highMv - lowMv));
      }
    }
    return 100;
  }

  function ocvMvToSoc(mv) {
    if (mv <= REAL_CELL_OCV_MV[0]) return 0;
    if (mv >= REAL_CELL_OCV_MV[8]) return 100;
    for (let i = 0; i < 8; i++) {
      if (mv <= REAL_CELL_OCV_MV[i + 1]) {
        const t = (mv - REAL_CELL_OCV_MV[i]) / (REAL_CELL_OCV_MV[i + 1] - REAL_CELL_OCV_MV[i]);
        return OCV_PCT[i] + t * (OCV_PCT[i + 1] - OCV_PCT[i]);
      }
    }
    return 100;
  }

  function pctToOcvMv(pct) {
    const p = Math.max(0, Math.min(100, pct));
    if (p <= 0) return REAL_CELL_OCV_MV[0];
    if (p >= 100) return REAL_CELL_OCV_MV[8];
    for (let i = 0; i < 8; i++) {
      if (p <= OCV_PCT[i + 1]) {
        const t = (p - OCV_PCT[i]) / (OCV_PCT[i + 1] - OCV_PCT[i]);
        return Math.round(REAL_CELL_OCV_MV[i] + t * (REAL_CELL_OCV_MV[i + 1] - REAL_CELL_OCV_MV[i]));
      }
    }
    return REAL_CELL_OCV_MV[8];
  }

  function pctToCellLevel(pct) {
    if (pct < 10) return 0;
    if (pct < 35) return 1;
    if (pct < 55) return 2;
    if (pct < 75) return 3;
    return 4;
  }

  function nextDuration(d) {
    if (d === 6) return 10;
    if (d === 10) return 15;
    if (d === 15) return 20;
    return 6;
  }

  function durationLevel(d) {
    if (d === 0) return 0;
    if (d <= 6) return 1;
    if (d <= 10) return 2;
    if (d <= 15) return 3;
    return 4;
  }

  // Box-Muller 标准正态随机（用于真实 ADC 热噪声与量产板卡个体离散）
  function randn() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  // 严格同步 bsp_power.c Battery_IirFilterMv() 整数对称舍入
  function batteryIirFilterMv(filteredMv, sampleMv) {
    if (sampleMv >= filteredMv) {
      return Math.floor((filteredMv * 7 + sampleMv + 7) / 8);
    }
    return Math.floor((filteredMv * 7 + sampleMv) / 8);
  }

  function makeHwProfile(mode) {
    if (mode === 'ideal') {
      return {
        mode: 'ideal',
        label: '理想零误差',
        vddRealMv: 3155,
        vbgRealMv: FW_VBG_MV,
        dividerReal: FW_DIVIDER_NUM / FW_DIVIDER_DEN,
        adcNoiseLsb: 0,
        vbgNoiseLsb: 0
      };
    }
    if (mode === 'random_lot') {
      // 量产离散：CMS80F2639 VBG 约 ±1.0% (1σ≈0.85%)，1%分压电阻上下两颗叠加 1σ≈0.6%，LDO 约 ±18mV
      const vbgErr = Math.max(-0.018, Math.min(0.018, randn() * 0.0085));
      const divErr = Math.max(-0.015, Math.min(0.015, randn() * 0.006));
      const vddErr = Math.max(-35, Math.min(35, Math.round(randn() * 15)));
      const sn = String(Math.floor(1000 + Math.random() * 9000));
      return {
        mode: 'random_lot',
        label: `量产抽检板 #${sn}`,
        vddRealMv: 3155 + vddErr,
        vbgRealMv: Number((FW_VBG_MV * (1 + vbgErr)).toFixed(2)),
        dividerReal: Number(((FW_DIVIDER_NUM / FW_DIVIDER_DEN) * (1 + divErr)).toFixed(5)),
        adcNoiseLsb: 1.5,
        vbgNoiseLsb: 1.3
      };
    }
    // 默认实板样机：VBG 真实值 765.0mV (+0.39% vs 固化 762mV) + 12-bit 量化与热噪声，
    // 复现真机 3824mV 首次开机 MCU ADC 读出 ~3806~3808mV → 41% 的真实表现
    return {
      mode: 'real_sample',
      label: '实板样机',
      vddRealMv: 3155,
      vbgRealMv: 765.0,
      dividerReal: FW_DIVIDER_NUM / FW_DIVIDER_DEN,
      adcNoiseLsb: 1.4,
      vbgNoiseLsb: 1.2
    };
  }

  class FirmwareCore {
    constructor(onLog) {
      this.onLog = onLog || function () {};
      this.simMs = 0;
      this.realMs = 0;
      this.paused = false;
      this.speed = 1;
      this.realKeyHold = true;
      this.debugBatteryPct = false; // 对应 ui_screen.h UI_DEBUG_BATTERY_PCT_ENABLE（量产正式版默认关闭）

      // 物理环境状态（真实电芯 SOC 与硬件板卡个体独立持久化，不与 Flash 记忆盲目强行对齐）
      this.usbConnected = false;
      this.lampConnected = true;
      this.trueSoc = this._loadCellSocFromStorage();
      this.hwProfile = this._loadHwProfileFromStorage();
      this.forcedLowVoltageMv = null; // 手动锁定 Vbat 电压 (mV)
      this.infiniteBattery = false;   // 无限电量测试模式（锁定 100%，不掉电、不触发低压关机）

      // NVM 双槽
      this.nvm = this._loadNvmFromStorage();

      // 内部调度累加器
      this._acc500ms = 0;
      this._acc1000ms = 0;
      this._blinkTicks = 0;
      this._fastBlinkTicks = 0;
      this.blinkPhase = 1;
      this.fastBlinkPhase = 1;

      this._initRuntime(true);
    }

    _loadCellSocFromStorage() {
      try {
        const raw = localStorage.getItem(CELL_KEY);
        if (raw !== null) {
          const v = Number(raw);
          if (Number.isFinite(v) && v >= 0 && v <= 100) return v;
        }
      } catch (e) {}
      return 68.0;
    }

    _persistCellSoc() {
      try {
        localStorage.setItem(CELL_KEY, this.trueSoc.toFixed(2));
      } catch (e) {}
    }

    _loadHwProfileFromStorage() {
      try {
        const raw = localStorage.getItem(HW_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && (p.mode === 'real_sample' || p.mode === 'random_lot' || p.mode === 'ideal') &&
              Number.isFinite(p.vbgRealMv) && Number.isFinite(p.dividerReal) && Number.isFinite(p.vddRealMv)) {
            return p;
          }
        }
      } catch (e) {}
      return makeHwProfile('real_sample');
    }

    _persistHwProfile() {
      try {
        localStorage.setItem(HW_KEY, JSON.stringify(this.hwProfile));
      } catch (e) {}
    }

    // 1:1 复刻 bsp_power.c Battery_FinishVbg()：10点 VBG 去极值取8点均值反推 VDD
    _measureVddViaVbg(initial) {
      const p = this.hwProfile;
      if (p.mode === 'ideal' || this.infiniteBattery) {
        this.mcuVddMv = p.vddRealMv;
        this.mcuVddReady = true;
        return this.mcuVddMv;
      }
      const idealAdc = (p.vbgRealMv / p.vddRealMv) * FW_ADC_FULL_SCALE;
      let sum = 0, minV = 0xFFFF, maxV = 0;
      for (let i = 0; i < ADC_VBG_SAMPLES; i++) {
        const adc = Math.max(1, Math.min(FW_ADC_FULL_SCALE, Math.round(idealAdc + randn() * p.vbgNoiseLsb)));
        if (adc < minV) minV = adc;
        if (adc > maxV) maxV = adc;
        sum += adc;
      }
      const avg = Math.floor((sum - minV - maxV + Math.floor((ADC_VBG_SAMPLES - 2) / 2)) / (ADC_VBG_SAMPLES - 2));
      if (avg <= 0) return this.mcuVddMv;
      const vddMv = Math.floor((FW_VBG_MV * FW_ADC_FULL_SCALE + Math.floor(avg / 2)) / avg);
      if (vddMv >= ADC_VDD_MIN_MV && vddMv <= ADC_VDD_MAX_MV) {
        if (initial || !this.mcuVddReady) {
          this.mcuVddMv = vddMv;
          this.mcuVddReady = true;
        } else {
          this.mcuVddMv = Math.floor((this.mcuVddMv * 3 + vddMv + 2) / 4);
        }
      }
      return this.mcuVddMv;
    }

    // 1:1 复刻 bsp_power.c Power_AdcService()：32点 AN9 去极值取30点均值，按当前 mcuVddMv 与 2085/1000 整数换算
    _sampleAdcGroupMv(vbatRealMv) {
      const p = this.hwProfile;
      if (p.mode === 'ideal' || this.infiniteBattery || this.forcedLowVoltageMv !== null) {
        return Math.round(vbatRealMv);
      }
      if (!this.mcuVddReady) this._measureVddViaVbg(true);
      const pinMv = vbatRealMv / p.dividerReal;
      const idealAdc = (pinMv / p.vddRealMv) * FW_ADC_FULL_SCALE;
      let sum = 0, minMv = 0xFFFF, maxMv = 0;
      for (let i = 0; i < ADC_BAT_SAMPLES; i++) {
        const adc = Math.max(0, Math.min(FW_ADC_FULL_SCALE, Math.round(idealAdc + randn() * p.adcNoiseLsb)));
        let mv = Math.floor((this.mcuVddMv * adc + Math.floor(FW_ADC_FULL_SCALE / 2)) / FW_ADC_FULL_SCALE);
        mv = Math.floor((mv * FW_DIVIDER_NUM + Math.floor(FW_DIVIDER_DEN / 2)) / FW_DIVIDER_DEN);
        if (mv < minMv) minMv = mv;
        if (mv > maxMv) maxMv = mv;
        sum += mv;
      }
      return Math.floor((sum - minMv - maxMv + Math.floor((ADC_BAT_SAMPLES - 2) / 2)) / (ADC_BAT_SAMPLES - 2));
    }

    // 1:1 复刻 bsp_power.c Battery_ConsumeSampleGroup()：首次建电先测 VBG，再连采 3 组取中位数（极差>20mV 最多重试2轮）
    _sampleBootOcvMedianMv(vbatRealMv) {
      const vddMv = this._measureVddViaVbg(true);
      let retries = 0;
      let groups = [0, 0, 0];
      while (true) {
        groups = [
          this._sampleAdcGroupMv(vbatRealMv),
          this._sampleAdcGroupMv(vbatRealMv),
          this._sampleAdcGroupMv(vbatRealMv)
        ];
        const minG = Math.min(groups[0], groups[1], groups[2]);
        const maxG = Math.max(groups[0], groups[1], groups[2]);
        if ((maxG - minG) <= ADC_BOOT_MAX_SPREAD_MV || retries >= ADC_BOOT_MAX_RETRIES) {
          const sorted = groups.slice().sort((a, b) => a - b);
          return { medianMv: sorted[1], groups, retries, vddMv };
        }
        retries++;
      }
    }

    setHwProfileMode(mode, reroll = false) {
      if (mode !== 'real_sample' && mode !== 'random_lot' && mode !== 'ideal') return;
      if (this.hwProfile.mode !== mode || reroll) {
        this.hwProfile = makeHwProfile(mode);
        this._persistHwProfile();
      }
      this.mcuVddReady = false;
      this._measureVddViaVbg(true);
      this.batAdcMv = this._sampleAdcGroupMv(this.batVbatMv);
      this.batFilteredMv = this.batAdcMv;
      const p = this.hwProfile;
      const diffMv = this.batAdcMv - this.batVbatMv;
      const diffStr = diffMv >= 0 ? `+${diffMv}` : `${diffMv}`;
      this._log(
        `切换硬件板卡 [${p.label}]：真实 VBG=${p.vbgRealMv}mV (固件762mV)，分压比=${p.dividerReal.toFixed(4)} (固件2.0850)，` +
        `实测 VDD=${this.mcuVddMv}mV，当前 ADC=${this.batAdcMv}mV (${diffStr}mV)`,
        'info'
      );
    }

    _log(msg, level = 'info') {
      this.onLog(this.simMs, msg, level);
    }

    _loadNvmFromStorage() {
      try {
        const raw = localStorage.getItem(NVM_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.slot === 'number') return parsed;
        }
      } catch (e) {}
      return {
        slot: -1,
        seq: 0,
        savedBatteryPct: 0xFF,
        hasBootHistory: false,
        batteryOnly: false,
        selectedMask: 0,
        channels: [
          { intensity: 0, duration_min: 6, order: 0xFF },
          { intensity: 0, duration_min: 6, order: 0xFF },
          { intensity: 0, duration_min: 6, order: 0xFF },
          { intensity: 0, duration_min: 6, order: 0xFF }
        ]
      };
    }

    _persistNvm() {
      try {
        localStorage.setItem(NVM_KEY, JSON.stringify(this.nvm));
      } catch (e) {}
    }

    _initRuntime(initialOff) {
      this.ctx = {
        state: ST_OFF,
        active_ch: CH_NONE,
        selected_mask: 0,
        ch: [
          { config: { intensity: 0, duration_min: 6, order: 0xFF }, remaining_s: 0, state: CH_DISABLED },
          { config: { intensity: 0, duration_min: 6, order: 0xFF }, remaining_s: 0, state: CH_DISABLED },
          { config: { intensity: 0, duration_min: 6, order: 0xFF }, remaining_s: 0, state: CH_DISABLED },
          { config: { intensity: 0, duration_min: 6, order: 0xFF }, remaining_s: 0, state: CH_DISABLED }
        ],
        last_activity_ms: this.simMs,
        config_change_ms: this.simMs,
        config_dirty: false,
        boot_feedback: 0, // 0 none, 1 first, 2 history
        charging: false,
        charge_full: false,
        unplug_timeout: 0,
        aging_stage: 0,
        aging_resting: false,
        aging_paused: false,
        aging_screen_phase: 0,
        aging_remaining_s: 0,
        aging_total_s: 0
      };

      // 电池与充电运行时状态（严格同步 bsp_power.c）
      this.batPct = 0;
      this.batReady = false;
      this.batFilterReady = false;
      this.polFastMv = 0;  // 快极化压差 V_p1 (mV，充电为正、放电为负，τ1=45s)
      this.polSlowMv = 0;  // 慢极化压差 V_p2 (mV，充电为正、放电为负，τ2=20min)
      this.batVbatMv = pctToOcvMv(this.trueSoc);
      this.mcuVddMv = 3155;
      this.mcuVddReady = false;
      this.vddRefreshAccMs = 0;
      this._measureVddViaVbg(true);
      this.batAdcMv = this._sampleAdcGroupMv(this.batVbatMv);
      this.batFilteredMv = 0;
      this.adcStartDelayMs = ADC_START_DELAY_MS;
      this.adcMedianSampleMs = ADC_BOOT_MEDIAN_SAMPLE_MS;
      this.therapyActive = false;
      this.chargeInhibit = false;
      this.chargeActive = false;
      this.chargeCurrentMa = 0;
      this.chargePhase = 'OFF';      // 'OFF' | 'TRICKLE' | 'CC' | 'CV' | 'FULL'
      this.chargerTerminated = false; // IP2332 满充停充锁存（拔电或 Vbat < 4.10V 时解除回充）
      this.p37Full = false;
      this.p37FullConfirmMs = 0;
      this.initOcvHoldoff = false;
      this.initOcvDone = false;
      this.initOcvElapsedMs = 0;
      this.therapySettleMs = 0;
      this.postTherapySettleMs = 0;
      this.chargeElapsedMs = 0;
      this.chargeLastMs = this.simMs;
      this.chargeEstValid = false;
      this.therapyAccumMas = 0;
      this.therapyStoppedValid = false;
      this.therapyStoppedMs = 0;
      this.rebaseTargetPct = 0xFF;
      this.rebaseStepS = 0;
      this.lowVoltActive = false;
      this.lowVoltSinceMs = 0;
      this.lowVoltSamples = 0;
      this.zeroBatActive = false;
      this.zeroBatSinceMs = 0;
      this.completeRestoreWaitRelease = false;
      this.completeRestoreSinceMs = 0;

      // GC9D01N TFT 上电与背光延迟状态 (P51 -> 5ms RST -> 35ms -> 0x11 -> 120ms -> 0x29)
      this.tftPowerOn = false;
      this.tftDisplayOn = false;
      this.tftInitActive = false;
      this.tftInitElapsedMs = 0;

      this.offChargeScreenActive = false;
      this.offChargeScreenSinceMs = 0;
      this.pauseChannelView = false;
      this.bootStartedMs = this.simMs;
      this.led1Mode = IND_MODE_OFF;
      this.led1Visible = false;
      this.pwmTargets = [0, 0, 0, 0];
      this.currentMa = 0;
      this.pendingBatterySavePct = 0xFF;

      // 模拟硬件加载 NVM
      this._loadConfigFromNvm();
      if (this.infiniteBattery) {
        this.trueSoc = 100;
        this.batPct = 100;
        this.batReady = true;
        this.batFilterReady = true;
        this.adcStartDelayMs = 0;
        this.adcMedianSampleMs = 0;
        this.initOcvDone = true;
        this.batVbatMv = pctToOcvMv(100);
        this.batAdcMv = this.batVbatMv;
        this.batFilteredMv = this.batVbatMv;
      } else if (this.nvm.savedBatteryPct <= 100) {
        this.batPct = this.nvm.savedBatteryPct;
        this.batReady = true;
        this.initOcvDone = true;
      } else {
        this.batReady = false;
        this.initOcvDone = false;
      }

      if (initialOff) {
        this.ctx.config_dirty = false;
        this.ctx.state = ST_OFF;
        if (this.usbConnected) {
          if (!this.batReady && !this.initOcvDone) {
            this.initOcvHoldoff = true;
            this.initOcvElapsedMs = 0;
          }
          this.offChargeScreenActive = true;
          this.offChargeScreenSinceMs = this.simMs;
          this._startTftInit();
        } else {
          this._powerOffTft();
        }
        this._updatePowerRails();
        this._updateOutputs();
      } else {
        this._startTftInit();
        this._enterState(ST_STANDBY);
      }
    }

    _loadConfigFromNvm() {
      if (this.nvm.slot < 0 || this.nvm.batteryOnly || !this.nvm.hasBootHistory) {
        // 严格同步 service_store.c Store_SetDefaults()：首次开机默认选中 590nm 黄光（6 分钟、1 档、黄色十字高亮）
        this.ctx.selected_mask = chMask(CH_YELLOW);
        this.ctx.active_ch = CH_YELLOW;
        this.ctx.boot_feedback = 1;
        for (let i = 0; i < CH_COUNT; i++) {
          this.ctx.ch[i].config = { intensity: 0, duration_min: 6, order: 0xFF };
          this.ctx.ch[i].state = CH_DISABLED;
          this.ctx.ch[i].remaining_s = 0;
        }
        this.ctx.ch[CH_YELLOW].config = { intensity: 1, duration_min: 6, order: 0 };
        this.ctx.ch[CH_YELLOW].state = CH_SELECTED;
        this.ctx.config_dirty = true;
        this.ctx.config_change_ms = this.simMs;
        return;
      }
      this.ctx.selected_mask = this.nvm.selectedMask & 0x0F;
      this.ctx.active_ch = CH_NONE;
      this.ctx.boot_feedback = 2;
      this.ctx.config_dirty = false;
      for (let i = 0; i < CH_COUNT; i++) {
        const c = this.nvm.channels[i];
        this.ctx.ch[i].config = { intensity: c.intensity, duration_min: c.duration_min, order: c.order };
        this.ctx.ch[i].state = (this.ctx.selected_mask & chMask(i)) ? CH_SELECTED : CH_DISABLED;
        this.ctx.ch[i].remaining_s = 0;
      }
    }

    _flushNvm(force) {
      if (!this.ctx.config_dirty && this.pendingBatterySavePct > 100) return;
      if (!force && (this.simMs - this.ctx.config_change_ms) < CONFIG_SAVE_DELAY_MS) return;
      if (this.ctx.state === ST_AGING || this.ctx.state === ST_BOOT) return;
      if (this.ctx.state === ST_RUNNING && (!force || this.ctx.config_dirty || this.pendingBatterySavePct > 100)) return;

      this.nvm.slot = (this.nvm.slot < 0) ? 0 : (this.nvm.slot ^ 1);
      this.nvm.seq += 1;
      if (this.pendingBatterySavePct <= 100) {
        this.nvm.savedBatteryPct = this.pendingBatterySavePct;
        this.pendingBatterySavePct = 0xFF;
      }
      if (this.ctx.state !== ST_OFF) {
        this.nvm.hasBootHistory = true;
        this.nvm.batteryOnly = false;
        this.nvm.selectedMask = this.ctx.selected_mask;
        this.nvm.channels = this.ctx.ch.map(c => ({ ...c.config }));
      } else if (!this.nvm.hasBootHistory) {
        this.nvm.batteryOnly = true;
      }
      this.ctx.config_dirty = false;
      this._persistNvm();
      this._log(`Flash 落盘 Slot ${this.nvm.slot ? 'B' : 'A'} #${this.nvm.seq} (电量 ${this.nvm.savedBatteryPct <= 100 ? this.nvm.savedBatteryPct + '%' : '无'})`);
    }

    _resetToFirstBootNvm() {
      this.nvm.slot = (this.nvm.slot < 0) ? 0 : (this.nvm.slot ^ 1);
      this.nvm.seq += 1;
      this.nvm.savedBatteryPct = 0xFF;
      this.nvm.hasBootHistory = false;
      this.nvm.batteryOnly = true;
      this.nvm.selectedMask = chMask(CH_YELLOW);
      this.nvm.channels = [
        { intensity: 1, duration_min: 6, order: 0 },
        { intensity: 0, duration_min: 6, order: 0xFF },
        { intensity: 0, duration_min: 6, order: 0xFF },
        { intensity: 0, duration_min: 6, order: 0xFF }
      ];
      this.ctx.config_dirty = false;
      this.pendingBatterySavePct = 0xFF;
      this.batReady = false;
      this.initOcvDone = false;
      this.batPct = 0;
      this._persistNvm();
      this._log('老化关机：Flash 已复原首开态（590nm/6min/1档）并清除电量记忆', 'warn');
    }

    eraseNvmFactory() {
      try { localStorage.removeItem(NVM_KEY); } catch (e) {}
      this.nvm = this._loadNvmFromStorage();
      this._initRuntime(true);
      this._log('已清空 Flash，模拟全新出厂空白机 (ST_OFF)', 'warn');
    }

    coldReset() {
      this._initRuntime(true);
      this._log('模拟断电冷重启完成，当前处于 ST_OFF (STOP)', 'warn');
    }

    // 严格同步 bsp_power.c Battery_RestartSampling()
    _restartBatterySampling(delayMs = ADC_START_DELAY_MS) {
      if (this.infiniteBattery) {
        this.batFilterReady = true;
        this.adcStartDelayMs = 0;
        this.adcMedianSampleMs = 0;
        this.lowVoltActive = false;
        this.lowVoltSamples = 0;
        return;
      }
      this.batFilterReady = false;
      this.batFilteredMv = 0;
      this.adcStartDelayMs = delayMs;
      this.adcMedianSampleMs = ADC_BOOT_MEDIAN_SAMPLE_MS;
      this.mcuVddReady = false;
      this.vddRefreshAccMs = 0;
      this.lowVoltActive = false;
      this.lowVoltSamples = 0;
    }

    // 物理环境控制
    setUsbConnected(connected) {
      connected = !!connected;
      if (this.usbConnected === connected) return;
      const wasCharging = this.ctx.charging;
      this.usbConnected = connected;
      if (connected) {
        this.forcedLowVoltageMv = null;
        this.ctx.unplug_timeout = 0;
        this.p37FullConfirmMs = 0;
        if (this.ctx.state === ST_STANDBY || this.ctx.state === ST_PAUSED || this.ctx.state === ST_COMPLETE) {
          // 同步 app_power.c：开机插电时从插电时刻重新计时 3 分钟无操作自动关机
          this.ctx.last_activity_ms = this.simMs;
        }
        this._log('Type-C 充电器已插入 (VBUS-DT=1)', 'ok');
        if (!this.batReady && !this.initOcvDone) {
          this.initOcvHoldoff = true;
          this.initOcvElapsedMs = 0;
          this._log('空白机首次插电：暂闭 Q7/ETA7014 200ms 采集零电流真实 OCV', 'info');
        }
        if (this.ctx.state === ST_OFF) {
          this.bootStartedMs = this.simMs;
          this.offChargeScreenActive = true;
          this.offChargeScreenSinceMs = this.simMs;
          this._startTftInit();
          this._log('关机充电：P51 上电背光先亮 (160ms 后 0x29 出图)，亮屏 10 秒');
        }
      } else {
        this.initOcvHoldoff = false;
        this.initOcvDone = false;
        this.chargeEstValid = false;
        this.chargeElapsedMs = 0;
        this.chargeLastMs = 0;
        this.p37FullConfirmMs = 0;
        this.chargerTerminated = false;
        this.chargeCurrentMa = 0;
        this.chargePhase = 'OFF';
        this._log('Type-C 充电器已拔出 (VBUS-DT=0)', 'warn');
        if (this.batReady && this.batPct === 0 && (this.ctx.state === ST_RUNNING || this.ctx.state === ST_AGING)) {
          this._log('0% 直供运行中途拔线：立即保护停灯！', 'err');
          if (this.ctx.state === ST_RUNNING) {
            this._pauseTherapy();
          } else {
            this._shutdown();
          }
          return;
        }
        if (wasCharging) {
          if (this.ctx.state !== ST_RUNNING && this.ctx.state !== ST_AGING && this.ctx.state !== ST_BOOT && this.batReady) {
            this.pendingBatterySavePct = this.batPct;
            this._flushNvm(true);
          }
          this.ctx.unplug_timeout = 1;
          this.ctx.last_activity_ms = this.simMs;
        }
        if (this.ctx.state === ST_OFF) {
          this.offChargeScreenActive = false;
          this._powerOffTft();
        }
      }
      this._updatePowerRails();
    }

    setLampConnected(connected) {
      connected = !!connected;
      if (this.lampConnected === connected) return;
      this.lampConnected = connected;
      this._log(connected ? '面罩灯板已插入 (Plug-DT=0)' : '面罩灯板已拔出 (Plug-DT=1)', connected ? 'ok' : 'warn');
      if (!connected) {
        if (this.ctx.state === ST_RUNNING) {
          this._enterState(ST_PAUSED);
          this._log('运行中拔灯：自动暂停并关闭四路 PWM', 'warn');
        } else if (this.ctx.state === ST_AGING && !this.ctx.aging_paused) {
          this.ctx.aging_paused = true;
          this._setTherapyActive(false);
          this._updateOutputs();
          this._log('老化中拔灯：暂停老化输出，插回后需短按 S1 恢复', 'warn');
        }
      }
    }

    setTrueSoc(socPct) {
      if (this.infiniteBattery) {
        this._log('当前处于无限电量模式（已锁定 100%），请先关闭无限电量后再手动调节 SOC', 'warn');
        return;
      }
      this.trueSoc = Math.max(0, Math.min(100, Number(socPct)));
      this._persistCellSoc();
      this.forcedLowVoltageMv = null;
      this.polFastMv = 0;
      this.polSlowMv = 0;
      this.batVbatMv = pctToOcvMv(this.trueSoc);
      if (this.chargerTerminated && this.batVbatMv < IP2332_VRC_MV) {
        this.chargerTerminated = false;
        this.p37FullConfirmMs = 0;
      }
      this.batAdcMv = this._sampleAdcGroupMv(this.batVbatMv);
      if (this.batFilterReady) this.batFilteredMv = this.batAdcMv;
      if (this.batReady && this.batPct === 0 && this.batAdcMv >= BATTERY_ZERO_UNLOCK_MV && !this.usbConnected && this.ctx.state !== ST_OFF) {
        // 模拟换电：重置采样滤波器以按实机 3 组中位数流程触发 0% 解锁
        this._restartBatterySampling(ADC_START_DELAY_MS);
      }
      this._log(`设定真实电芯 SOC = ${this.trueSoc.toFixed(0)}% (真值 ${this.batVbatMv} mV / ADC ${this.batAdcMv} mV，固件当前记忆 ${this.batReady ? this.batPct + '%' : '未建电'})`);
    }

    setManualVoltageMv(mv) {
      if (this.infiniteBattery) {
        this._log('当前处于无限电量模式（已锁定 100%），请先关闭无限电量后再手动调压', 'warn');
        return;
      }
      const clamped = Math.max(2500, Math.min(4350, Math.round(Number(mv))));
      if (!Number.isFinite(clamped)) return;
      // 直接将电芯调整至目标电压（不锁定，后续充放电、带载压降与极化弛豫照常动态运行）
      this.forcedLowVoltageMv = null;
      this.polFastMv = 0;
      if (clamped >= REAL_CELL_OCV_MV[0]) {
        this.trueSoc = ocvMvToSoc(clamped);
        this.polSlowMv = 0;
      } else {
        // 低于 3.30V（如输入 3.15V 测低压保护）：真实 SOC 归 0%，差值注入慢极化，既能稳定触发 8s/15s 低压保护，插电也能立即回升
        this.trueSoc = 0;
        this.polSlowMv = clamped - pctToOcvMv(0);
      }
      this._persistCellSoc();
      this.batVbatMv = clamped;
      if (this.chargerTerminated && clamped < IP2332_VRC_MV) {
        this.chargerTerminated = false;
        this.p37FullConfirmMs = 0;
      }
      this.batAdcMv = this._sampleAdcGroupMv(clamped);
      if (this.batFilterReady) this.batFilteredMv = this.batAdcMv;
      if (this.batReady && this.batPct === 0 && this.batAdcMv >= BATTERY_ZERO_UNLOCK_MV && !this.usbConnected && this.ctx.state !== ST_OFF) {
        this._restartBatterySampling(ADC_START_DELAY_MS);
      }
      this._log(`已调整电池端电压至 ${clamped} mV (${(clamped / 1000).toFixed(3)} V，MCU ADC 读数 ${this.batAdcMv} mV，对应真实 SOC ${this.trueSoc.toFixed(1)}%)`, clamped < BATTERY_SHUTDOWN_MV ? 'warn' : 'ok');
    }

    clearManualVoltage() {
      if (this.forcedLowVoltageMv === null) return;
      this.forcedLowVoltageMv = null;
      this.lowVoltActive = false;
      this.lowVoltSamples = 0;
      this._log('已解除 Vbat 手动锁定：恢复自动 OCV / 带载压降模型');
    }

    setInfiniteBattery(enabled) {
      this.infiniteBattery = !!enabled;
      if (this.infiniteBattery) {
        this.forcedLowVoltageMv = null;
        this.polFastMv = 0;
        this.polSlowMv = 0;
        this.lowVoltActive = false;
        this.lowVoltSamples = 0;
        this.zeroBatActive = false;
        this.trueSoc = 100;
        this.batPct = 100;
        this.batReady = true;
        this.batFilterReady = true;
        this.adcStartDelayMs = 0;
        this.adcMedianSampleMs = 0;
        this.therapyAccumMas = 0;
        this.rebaseTargetPct = 0xFF;
        this.rebaseStepS = 0;
        this.batVbatMv = pctToOcvMv(100);
        this.batAdcMv = this.batVbatMv;
        this.batFilteredMv = this.batVbatMv;
        this._updatePowerRails();
        this._persistCellSoc();
        this._log('无限电量模式已开启：电量锁定 100%，不掉电、不触发低压关机', 'ok');
      } else {
        this._log('无限电量模式已关闭：恢复正常充放电与电压曲线');
      }
    }

    // TFT 上电/下电时序控制 (1:1 复刻 bsp_tft.c Tft_InitStep)
    _startTftInit() {
      this.tftPowerOn = true;
      this.tftDisplayOn = false;
      this.tftInitActive = true;
      this.tftInitElapsedMs = 0;
    }

    _powerOffTft() {
      this.tftPowerOn = false;
      this.tftDisplayOn = false;
      this.tftInitActive = false;
      this.tftInitElapsedMs = 0;
    }

    // 状态切换（严格同步 bsp_power.c Battery_SetTherapyActive）
    _setTherapyActive(active) {
      if (this.therapyActive === active) return;
      this.therapyActive = active;
      this.lowVoltActive = false;
      this.lowVoltSamples = 0;
      if (active) {
        this.therapySettleMs = BATTERY_THERAPY_SETTLE_MS;
        this.postTherapySettleMs = 0;
      } else {
        this.therapySettleMs = 0;
        this.postTherapySettleMs = ADC_STABLE_DELAY_MS;
        this.therapyStoppedValid = true;
        this.therapyStoppedMs = this.simMs;
        if (!this.infiniteBattery) {
          this.batFilterReady = false;
          this.batFilteredMv = 0;
          this.adcStartDelayMs = ADC_STABLE_DELAY_MS;
          this.adcMedianSampleMs = ADC_BOOT_MEDIAN_SAMPLE_MS;
        }
      }
    }

    _enterState(state) {
      const prev = this.ctx.state;
      const lampActive = (state === ST_RUNNING) || (state === ST_AGING && !this.ctx.aging_resting && !this.ctx.aging_paused);
      this.ctx.state = state;
      this._setTherapyActive(lampActive);
      this.chargeInhibit = (state === ST_RUNNING || state === ST_AGING);
      if (prev === ST_RUNNING && (state === ST_PAUSED || state === ST_COMPLETE) && this.batReady) {
        this.pendingBatterySavePct = this.batPct;
        this._flushNvm(true);
      }
      if (state === ST_PAUSED) {
        this.ctx.active_ch = CH_NONE;
        this.pauseChannelView = false;
      }
      if (state === ST_STANDBY || state === ST_PAUSED || state === ST_COMPLETE) {
        this.ctx.last_activity_ms = this.simMs;
      }
      if (prev !== state) {
        this._log(`状态切换：${STATE_NAMES[prev]} → ${STATE_NAMES[state]}`);
      }
      this._updatePowerRails();
      this._updateOutputs();
    }

    _powerOn() {
      this._log('长按 S1 2s：开机初始化（P51 上电背光先亮，160ms 后 0x29 出图）', 'ok');
      this.bootStartedMs = this.simMs;
      this.ctx.unplug_timeout = 0;
      this.offChargeScreenActive = false;
      this.completeRestoreWaitRelease = false;
      this._restartBatterySampling(ADC_START_DELAY_MS);
      this._startTftInit();
      this._loadConfigFromNvm();
      if (!this.batReady && this.nvm.savedBatteryPct <= 100) {
        this.batPct = this.nvm.savedBatteryPct;
        this.batReady = true;
        this.initOcvDone = true;
      }
      this._enterState(ST_STANDBY);
    }

    _shutdown() {
      const wasAging = (this.ctx.state === ST_AGING);
      this._enterState(ST_SHUTDOWN);
      if (wasAging) {
        this._resetToFirstBootNvm();
      } else {
        if (this.batReady) this.pendingBatterySavePct = this.batPct;
        this._flushNvm(true);
      }
      this.ctx.state = ST_OFF;
      this.offChargeScreenActive = false;
      this._powerOffTft();
      this._updatePowerRails();
      this._updateOutputs();
      this._log('进入 ST_OFF（STOP 低功耗关机态，P51 断电熄屏）');
    }

    // 治疗控制
    _limitOneCell(targetPct) {
      if (!this.batReady) return targetPct;
      const cur = pctToCellLevel(this.batPct);
      const tgt = pctToCellLevel(targetPct);
      if (tgt > cur + 1) return [10, 35, 55, 75][cur] || 75;
      if (tgt + 1 < cur) return [9, 9, 34, 54, 74][cur] || 9;
      return targetPct;
    }

    // 严格同步 bsp_power.c Battery_RebaseTherapyStartPct()
    _rebaseTherapyStart() {
      if (this.infiniteBattery || this.usbConnected) return;
      if (!this.batFilterReady || this.batFilteredMv === 0) return;
      if (this.therapyStoppedValid && (this.simMs - this.therapyStoppedMs) < BATTERY_REBASE_COOLDOWN_MS) return;
      const targetPct = voltageToPct(this.batFilteredMv);
      if (!this.batReady) {
        this.batPct = targetPct;
        this.batReady = true;
        this.rebaseTargetPct = 0xFF;
        this.rebaseStepS = 0;
        this.therapyAccumMas = 0;
        return;
      }
      if (targetPct >= this.batPct) return;
      if ((this.batPct - targetPct) < BATTERY_REBASE_DEADBAND_PCT) return;
      const stepped = this._limitOneCell(targetPct);
      this.batPct = stepped;
      if (stepped > targetPct) {
        this.rebaseTargetPct = targetPct;
        this.rebaseStepS = 0;
      } else {
        this.rebaseTargetPct = 0xFF;
        this.rebaseStepS = 0;
      }
      this.therapyAccumMas = 0;
      this._log(`治疗建基下修电量至 ${this.batPct}% (目标 ${targetPct}%)`, 'warn');
    }

    _startNewTherapy() {
      this._rebaseTherapyStart();
      for (let i = 0; i < CH_COUNT; i++) {
        if (this.ctx.selected_mask & chMask(i)) {
          this.ctx.ch[i].remaining_s = this.ctx.ch[i].config.duration_min * 60;
          this.ctx.ch[i].state = CH_ACTIVE;
        } else {
          this.ctx.ch[i].remaining_s = 0;
          this.ctx.ch[i].state = CH_DISABLED;
        }
      }
      this.ctx.boot_feedback = 0;
      this._enterState(ST_RUNNING);
    }

    _pauseTherapy() {
      this._enterState(ST_PAUSED);
    }

    _resumeTherapy() {
      let anyLeft = false;
      for (let i = 0; i < CH_COUNT; i++) {
        if ((this.ctx.selected_mask & chMask(i)) && this.ctx.ch[i].remaining_s > 0) {
          this.ctx.ch[i].state = CH_ACTIVE;
          anyLeft = true;
        }
      }
      this._enterState(anyLeft ? ST_RUNNING : ST_COMPLETE);
    }

    _startAging() {
      this._rebaseTherapyStart();
      this.ctx.aging_stage = 0;
      this.ctx.aging_resting = false;
      this.ctx.aging_paused = false;
      this.ctx.aging_screen_phase = 0;
      this.ctx.aging_remaining_s = AGING_RUN_SECONDS;
      this.ctx.aging_total_s = 0;
      this.ctx.boot_feedback = 0;
      this._enterState(ST_AGING);
      this._log('进入产线老化模式 (5 段 × 30min 亮 / 3min 歇，上限 48h)', 'warn');
    }

    // 配置按键逻辑 (严格同步 app_config.c)
    _markConfigDirty() {
      this.ctx.config_dirty = true;
      this.ctx.config_change_ms = this.simMs;
      this.ctx.boot_feedback = 0;
    }

    _selectChannel(ch) {
      this.ctx.active_ch = ch;
      if (this.ctx.state === ST_PAUSED) this.pauseChannelView = true;
      this.ctx.boot_feedback = 0;
      if ((this.ctx.selected_mask & chMask(ch)) === 0) {
        this.ctx.selected_mask |= chMask(ch);
        this.ctx.ch[ch].state = CH_SELECTED;
        if (this.ctx.ch[ch].config.duration_min === 0) this.ctx.ch[ch].config.duration_min = 6;
        if (this.ctx.ch[ch].config.intensity === 0) this.ctx.ch[ch].config.intensity = 1;
        if (this.ctx.state === ST_PAUSED) {
          this.ctx.ch[ch].remaining_s = this.ctx.ch[ch].config.duration_min * 60;
        }
        let maxOrd = -1;
        for (let i = 0; i < CH_COUNT; i++) {
          if ((this.ctx.selected_mask & chMask(i)) && i !== ch && this.ctx.ch[i].config.order !== 0xFF) {
            if (this.ctx.ch[i].config.order > maxOrd) maxOrd = this.ctx.ch[i].config.order;
          }
        }
        this.ctx.ch[ch].config.order = maxOrd + 1;
        this._markConfigDirty();
      }
      if (this.ctx.state === ST_PAUSED) {
        for (let i = 0; i < CH_COUNT; i++) {
          if ((this.ctx.selected_mask & chMask(i)) && this.ctx.ch[i].state === CH_FINISHED) {
            this.ctx.ch[i].state = CH_SELECTED;
            this.ctx.ch[i].remaining_s = this.ctx.ch[i].config.duration_min * 60;
          }
        }
      }
    }

    _cancelChannel(ch) {
      if ((this.ctx.selected_mask & chMask(ch)) === 0) return;
      this.ctx.selected_mask &= ~chMask(ch);
      this.ctx.ch[ch].state = CH_DISABLED;
      this.ctx.ch[ch].remaining_s = 0;
      this.ctx.ch[ch].config.duration_min = 0;
      this.ctx.ch[ch].config.intensity = 0;
      this.ctx.ch[ch].config.order = 0xFF;
      if (this.ctx.active_ch === ch) this.ctx.active_ch = CH_NONE;
      // 压缩顺序
      const selected = [];
      for (let i = 0; i < CH_COUNT; i++) {
        if (this.ctx.selected_mask & chMask(i)) selected.push(i);
      }
      selected.sort((a, b) => this.ctx.ch[a].config.order - this.ctx.ch[b].config.order);
      selected.forEach((id, idx) => { this.ctx.ch[id].config.order = idx; });
      this._markConfigDirty();
      this._log(`长按取消通道：${['590黄', '630红', '460蓝', '940红外'][ch]}`);
    }

    _adjustTime() {
      const ch = this.ctx.active_ch;
      if (ch >= CH_COUNT || (this.ctx.selected_mask & chMask(ch)) === 0) return;
      if (this.ctx.state === ST_PAUSED) {
        const fullS = this.ctx.ch[ch].config.duration_min * 60;
        this.pauseChannelView = true;
        if (this.ctx.ch[ch].remaining_s < fullS) {
          this.ctx.ch[ch].remaining_s = fullS;
          return;
        }
      }
      const d = nextDuration(this.ctx.ch[ch].config.duration_min);
      this.ctx.ch[ch].config.duration_min = d;
      if (this.ctx.state === ST_PAUSED) this.ctx.ch[ch].remaining_s = d * 60;
      this._markConfigDirty();
    }

    _adjustBrightness() {
      const ch = this.ctx.active_ch;
      if (ch >= CH_COUNT || (this.ctx.selected_mask & chMask(ch)) === 0) return;
      if (this.ctx.state === ST_PAUSED) this.pauseChannelView = true;
      this.ctx.ch[ch].config.intensity = (this.ctx.ch[ch].config.intensity >= 3) ? 1 : (this.ctx.ch[ch].config.intensity + 1);
      this._markConfigDirty();
    }

    // 严格同步 app_system.c ST_COMPLETE 按键复原防连发：全部按键松开时解除屏蔽
    notifyAllKeysReleased() {
      this.completeRestoreWaitRelease = false;
    }

    // 统一按键事件入口
    handleKeyEvent(keyName, eventType) {
      if (keyName === 'start' && eventType === 'long') {
        this.completeRestoreWaitRelease = false;
        if (this.ctx.state === ST_OFF) this._powerOn();
        else this._shutdown();
        return;
      }
      if (this.ctx.state === ST_FAULT || this.ctx.state === ST_OFF || this.ctx.state === ST_SHUTDOWN) return;
      if (this.completeRestoreWaitRelease) {
        if ((this.simMs - this.completeRestoreSinceMs) < COMPLETE_KEY_RELEASE_TIMEOUT_MS) return;
        this.completeRestoreWaitRelease = false;
      }
      // 非运行态 0% 未充电屏蔽非关机按键
      if (this.ctx.state !== ST_RUNNING && this.ctx.state !== ST_AGING &&
          !this.usbConnected && this.batReady && this.batPct === 0) return;

      if (this.ctx.state === ST_AGING) {
        if (keyName === 'aging_combo') {
          this.ctx.aging_resting = false;
          this.ctx.aging_paused = false;
          this.ctx.aging_screen_phase = 0;
          this._enterState(ST_STANDBY);
        } else if (keyName === 'start' && eventType === 'short' && this.ctx.aging_paused && this.lampConnected) {
          this.ctx.aging_paused = false;
          if (!this.ctx.aging_resting) this._setTherapyActive(true);
          this._updateOutputs();
          this._log('老化模式插回灯板后短按 S1 恢复续跑', 'ok');
        }
        return;
      }

      if (keyName === 'aging_combo') {
        if (this.ctx.state === ST_STANDBY && this.lampConnected && this.batReady && (this.usbConnected || this.batPct > 0)) {
          this._startAging();
        } else {
          this._log('老化启动条件未满足（需待机、灯板已连、电量就绪且有电或插电）', 'warn');
        }
        return;
      }

      if (this.ctx.unplug_timeout === 1) this.ctx.unplug_timeout = 2;
      if (this.ctx.state === ST_STANDBY || this.ctx.state === ST_PAUSED || this.ctx.state === ST_COMPLETE) {
        this.ctx.last_activity_ms = this.simMs;
      }

      if (this.ctx.state === ST_RUNNING) {
        if (keyName === 'start' && eventType === 'short') this._pauseTherapy();
        return;
      }

      if (this.ctx.state === ST_COMPLETE) {
        for (let i = 0; i < CH_COUNT; i++) {
          if (this.ctx.selected_mask & chMask(i)) {
            this.ctx.ch[i].remaining_s = 0;
            this.ctx.ch[i].state = CH_SELECTED;
          }
        }
        this.completeRestoreWaitRelease = true;
        this.completeRestoreSinceMs = this.simMs;
        this._enterState(ST_STANDBY);
        return;
      }

      if (keyName === 'start' && eventType === 'short') {
        if (!this.batReady || (!this.usbConnected && this.batPct === 0)) {
          this._log('电量未就绪或 0% 未插 Type-C，暂缓启动治疗', 'warn');
          return;
        }
        if (!this.lampConnected) {
          this._log('未检测到面罩灯板 (Plug-DT)，无法启动治疗', 'warn');
          return;
        }
        if (this.ctx.selected_mask === 0) return;
        if (this.ctx.config_dirty && this.batReady) this.pendingBatterySavePct = this.batPct;
        this._flushNvm(true);
        if (this.ctx.state === ST_STANDBY) this._startNewTherapy();
        else if (this.ctx.state === ST_PAUSED) this._resumeTherapy();
        return;
      }

      const chMap = { '590': CH_YELLOW, '630': CH_RED, '460': CH_BLUE, '940': CH_NIR_940 };
      if (keyName in chMap) {
        if (eventType === 'short') this._selectChannel(chMap[keyName]);
        else if (eventType === 'long') this._cancelChannel(chMap[keyName]);
        return;
      }
      if (eventType !== 'short') return;
      if (keyName === 'time') this._adjustTime();
      else if (keyName === 'brightness') this._adjustBrightness();
    }

    // 计算四路 PWM 目标与实时功耗 (1:1 复刻 app_therapy.c)
    _updateOutputs() {
      const targets = [0, 0, 0, 0];
      let activeCount = 0;
      let activeMask = 0;
      let maxInt = 0;
      let lastCh = 0;
      const agingMask = (this.ctx.state === ST_AGING && !this.ctx.aging_resting && !this.ctx.aging_paused)
        ? AGING_STAGE_MASK[this.ctx.aging_stage] : 0;

      for (let i = 0; i < CH_COUNT; i++) {
        if (this.ctx.state === ST_AGING) {
          if (agingMask & chMask(i)) {
            targets[i] = THERAPY_DUTY[i][2];
            activeCount++;
            activeMask |= chMask(i);
            lastCh = i;
            maxInt = 3;
          }
        } else if (this.ctx.state === ST_RUNNING &&
                   (this.ctx.selected_mask & chMask(i)) &&
                   this.ctx.ch[i].state === CH_ACTIVE &&
                   this.ctx.ch[i].remaining_s > 0) {
          const inten = this.ctx.ch[i].config.intensity;
          if (inten >= 1 && inten <= 3) {
            targets[i] = THERAPY_DUTY[i][inten - 1];
            activeCount++;
            activeMask |= chMask(i);
            lastCh = i;
            if (inten > maxInt) maxInt = inten;
          }
        }
      }

      if (activeCount > 1) {
        const targetTotal = COMBINED_DUTY_TOTAL[activeCount - 2][maxInt - 1];
        let allocated = 0;
        for (let i = 0; i < CH_COUNT; i++) {
          if (targets[i] === 0) continue;
          if (i === lastCh) {
            targets[i] = (allocated < targetTotal) ? (targetTotal - allocated) : 0;
          } else {
            let ti = Math.floor((targetTotal * COLOR_MIX_WEIGHT[activeMask][i] + 500) / 1000);
            if (ti > targetTotal - allocated) ti = targetTotal - allocated;
            targets[i] = ti;
            allocated += ti;
          }
        }
      }

      this.pwmTargets = targets;

      if (activeCount === 0) {
        if (this.ctx.state === ST_OFF) {
          this.currentMa = this.usbConnected ? 0 : STOP_TOTAL_MA;
        } else {
          this.currentMa = this.usbConnected ? 0 : STANDBY_CURRENT_MA;
        }
      } else {
        let ledMaX1000 = 0;
        for (let i = 0; i < CH_COUNT; i++) {
          ledMaX1000 += THERAPY_FULL_MA[i] * targets[i];
        }
        let ledMa = Math.floor((ledMaX1000 + 500) / 1000);
        ledMa = Math.floor((ledMa * THERAPY_MULTI_SCALE_PCT[activeCount - 1] + 50) / 100);
        // 严格同步 app_therapy.c:184-190：滤波未就绪时 Battery_GetFilteredMv() 返回 0，回退标称 3700mV
        const filtMv = this.batFilterReady ? this.batFilteredMv : 0;
        const vbat = Math.max(3200, Math.min(4200, filtMv || THERAPY_NOMINAL_VBAT_MV));
        ledMa = Math.floor((ledMa * THERAPY_NOMINAL_VBAT_MV + Math.floor(vbat / 2)) / vbat);
        this.currentMa = ledMa + THERAPY_SYSTEM_CURRENT_MA;
      }
    }

    // 严格同步 bsp_power.c:611-648 & Power_GetFull() 充电激活边沿与满充判定
    _updatePowerRails() {
      const prevChargeActive = this.chargeActive;
      const nextChargeActive = this.usbConnected && !this.chargeInhibit && !this.initOcvHoldoff;
      this.chargeActive = nextChargeActive;
      if (prevChargeActive !== nextChargeActive) {
        this.p37FullConfirmMs = 0;
        this.lowVoltActive = false;
        this.lowVoltSamples = 0;
        if (nextChargeActive) {
          this.chargeEstValid = this.batReady;
          this.chargeElapsedMs = 0;
          this.chargeLastMs = this.simMs;
          this.rebaseTargetPct = 0xFF;
          this.rebaseStepS = 0;
          this.therapyAccumMas = 0;
          if (!this.infiniteBattery) {
            this.batFilterReady = false;
            this.batFilteredMv = 0;
            this.adcStartDelayMs = ADC_STABLE_DELAY_MS;
            this.adcMedianSampleMs = ADC_BOOT_MEDIAN_SAMPLE_MS;
          }
        } else {
          if (!this.infiniteBattery) {
            this.batFilterReady = false;
            this.batFilteredMv = 0;
            this.adcStartDelayMs = ADC_START_DELAY_MS;
            this.adcMedianSampleMs = ADC_BOOT_MEDIAN_SAMPLE_MS;
          }
        }
      }
      const p37Low = this.chargeActive && (this.chargerTerminated || this.trueSoc >= 99.95);
      if (!p37Low) this.p37FullConfirmMs = 0;
      this.p37Full = p37Low && (this.p37FullConfirmMs >= CHARGE_FULL_CONFIRM_MS) &&
        this.batFilterReady && (this.batFilteredMv >= BATTERY_CHARGE_FULL_MIN_MV);
      this.ctx.charging = this.chargeActive;
      this.ctx.charge_full = this.p37Full;
    }

    _updateIndicatorMode() {
      let mode = IND_MODE_OFF;
      let selCount = 0;
      for (let i = 0; i < CH_COUNT; i++) if (this.ctx.selected_mask & chMask(i)) selCount++;

      if (this.ctx.charging) {
        // 严格同步 app_ui.c / bsp_indicator.c：开机/复位 500ms 内屏蔽充电 LED1 输出，满 500ms 后显示慢闪或充满常亮
        const bootSuppress = ((this.simMs - this.bootStartedMs) < UI_CHARGE_LED1_BOOT_DELAY_MS);
        mode = bootSuppress ? IND_MODE_OFF : (this.ctx.charge_full ? IND_MODE_ON : IND_MODE_BLINK);
      } else if (this.ctx.state !== ST_OFF && this.ctx.state !== ST_SHUTDOWN) {
        if (this.ctx.state === ST_AGING) mode = IND_MODE_FAST_BLINK;
        else if (this.ctx.state === ST_RUNNING) mode = IND_MODE_ON;
        else if (this.ctx.state === ST_PAUSED || this.ctx.state === ST_COMPLETE ||
                 this.ctx.boot_feedback === 1 || selCount >= 2) {
          mode = IND_MODE_BLINK;
        }
      }
      this.led1Mode = mode;
      if (mode === IND_MODE_ON) this.led1Visible = true;
      else if (mode === IND_MODE_BLINK) this.led1Visible = !!this.blinkPhase;
      else if (mode === IND_MODE_FAST_BLINK) this.led1Visible = !!this.fastBlinkPhase;
      else this.led1Visible = false;
    }

    // 推进二阶 RC Thevenin 极化电压并返回当前电池端电压（signedCurrentMa：充电>0，放电<0，静置≈0）
    _stepBatteryVoltage(signedCurrentMa, dtSec) {
      const a1 = 1 - Math.exp(-dtSec / CELL_TAU1_S);
      const a2 = 1 - Math.exp(-dtSec / CELL_TAU2_S);
      // 低电量末端 (<20% SOC) 放电欧姆内阻与浓差极化非线性抬升，还原 3.20V 带载关机后空载回弹至 ~3.50V
      let r0 = CELL_R0_OHM;
      let r1 = CELL_R1_OHM;
      let r2 = CELL_R2_OHM;
      if (!this.infiniteBattery && signedCurrentMa < 0 && this.trueSoc < CELL_LOW_SOC_KNEE_PCT) {
        const u = (CELL_LOW_SOC_KNEE_PCT - this.trueSoc) / CELL_LOW_SOC_KNEE_PCT;
        const u2 = u * u;
        r0 = CELL_R0_OHM * (1 + 1.45 * u2);
        r1 = CELL_R1_OHM * (1 + 2.00 * u2);
        r2 = CELL_R2_OHM * (1 + 2.10 * u2);
      }
      this.polFastMv += (signedCurrentMa * r1 - this.polFastMv) * a1;
      this.polSlowMv += (signedCurrentMa * r2 - this.polSlowMv) * a2;
      if (this.forcedLowVoltageMv !== null) return this.forcedLowVoltageMv;
      const ocv = this.infiniteBattery ? pctToOcvMv(100) : pctToOcvMv(this.trueSoc);
      const ohmMv = signedCurrentMa * r0;
      let v = Math.round(ocv + ohmMv + this.polFastMv + this.polSlowMv);
      if (signedCurrentMa > 0) v = Math.min(IP2332_VCV_MV, v);
      return Math.max(2700, v);
    }

    _tick500ms() {
      if (this.therapySettleMs > 0) this.therapySettleMs = Math.max(0, this.therapySettleMs - 500);
      if (this.postTherapySettleMs > 0) this.postTherapySettleMs = Math.max(0, this.postTherapySettleMs - 500);

      this._updatePowerRails();

      // 物理电芯电压与充放电推进（按 IP2332 R45=2K 真实 涓流/CC 1725mA/CV 4.20V 渐降/I_STOP 173mA 停充/4.10V 回充模型）
      if (this.chargeActive) {
        this.lowVoltActive = false;
        this.lowVoltSamples = 0;
        let chgMa = 0;
        if (this.infiniteBattery) {
          this.chargerTerminated = true;
          this.chargePhase = 'FULL';
          chgMa = 0;
        } else {
          const ocv = pctToOcvMv(this.trueSoc);
          if (this.chargerTerminated) {
            // IP2332 充满后回充检测：Vbat 跌破 V_RC (4.10V) 重新开启充电
            if (this.batVbatMv < IP2332_VRC_MV) {
              this.chargerTerminated = false;
              this.p37FullConfirmMs = 0;
              this._log('电池电压低于回充阈值 (4.10V)：IP2332 重新启动充电', 'info');
            } else {
              this.chargePhase = 'FULL';
              chgMa = 0;
            }
          }
          if (!this.chargerTerminated) {
            const vNoLoad = ocv + this.polFastMv + this.polSlowMv;
            if (this.batVbatMv < IP2332_VTK_MV) {
              // 涓流充电阶段 (Vbat < 3.00V, I_TK = 1/5 I_CC = 345mA)
              chgMa = IP2332_ITK_MA;
              this.chargePhase = 'TRICKLE';
            } else if ((vNoLoad + IP2332_ICC_MA * CELL_R0_OHM) <= IP2332_VCV_MV) {
              // 恒流充电阶段 (R45=2K → I_CC = 1725mA)
              chgMa = IP2332_ICC_MA;
              this.chargePhase = 'CC';
            } else {
              // 恒压充电阶段 (V_CV = 4.20V 钳位，电流随 OCV 与极化平滑衰减至 I_STOP)
              chgMa = Math.max(0, (IP2332_VCV_MV - vNoLoad) / CELL_R0_OHM);
              this.chargePhase = 'CV';
              if ((chgMa <= IP2332_ISTOP_MA && ocv >= IP2332_VSV_MV) || this.trueSoc >= 99.95) {
                this.chargerTerminated = true;
                this.chargePhase = 'FULL';
                chgMa = 0;
              }
            }
          }
          if (chgMa > 0) {
            this.trueSoc = Math.min(100, this.trueSoc + (chgMa * 0.5) / (REAL_CHARGE_CAP_MAH * 36));
          }
        }
        this.chargeCurrentMa = Math.round(chgMa);
        this.batVbatMv = this._stepBatteryVoltage(chgMa, 0.5);
        this.batAdcMv = this._sampleAdcGroupMv(this.batVbatMv);
        if (this.batFilterReady) {
          this.batFilteredMv = batteryIirFilterMv(this.batFilteredMv, this.batAdcMv);
        }

        // P37 满充 5 秒连续防抖 (BOARD_CHARGE_FULL_ON_TICKS = 1000 * 5ms，满充输出仍受 batFilterReady && >=4000mV 门控)
        if (this.chargerTerminated) {
          this.p37FullConfirmMs = Math.min(CHARGE_FULL_CONFIRM_MS, this.p37FullConfirmMs + 500);
        } else {
          this.p37FullConfirmMs = 0;
        }
        this._updatePowerRails();

        if (this.p37Full) {
          if (this.batPct < 100) this._log('IP2332 P37 连续 5s 确认满充：同步电量 100%，LED1 常亮', 'ok');
          this.batPct = 100;
          this.batReady = true;
          this.chargeElapsedMs = 0;
          this.chargeLastMs = this.simMs;
        } else {
          if (!this.chargeEstValid) {
            this.chargeEstValid = true;
            this.chargeLastMs = this.simMs;
            this.chargeElapsedMs = 0;
          }
          if (this.batPct >= 100) {
            this.chargeLastMs = this.simMs;
          } else if (this.batPct >= 99) {
            this.chargeElapsedMs = 0;
          } else {
            this.chargeElapsedMs += 500;
            while (this.batPct < 99) {
              const stepMs = (this.batPct < BATTERY_CHARGE_CV_START_PCT)
                ? BATTERY_CHARGE_CC_MS_PER_PCT
                : BATTERY_CHARGE_CV_MS_PER_PCT;
              if (this.chargeElapsedMs < stepMs) break;
              this.chargeElapsedMs -= stepMs;
              this.batPct = this._limitOneCell(this.batPct + 1);
            }
            if (this.batPct >= 99) {
              this.batPct = 99;
              this.chargeElapsedMs = 0;
            }
          }
          this.batReady = true;
        }
      } else {
        this.chargeCurrentMa = 0;
        this.chargePhase = 'OFF';
        // 非充电态：使用二阶 RC Thevenin 模型，真实体现欧姆瞬时回弹 + 快极化(1~3min) + 慢扩散(15~60min)弛豫
        let signedMa = 0;
        if (!this.infiniteBattery && !this.usbConnected) {
          if (this.therapyActive) signedMa = -this.currentMa;
          else if (this.ctx.state !== ST_OFF && this.ctx.state !== ST_SHUTDOWN) signedMa = -STANDBY_CURRENT_MA;
          else signedMa = -STOP_TOTAL_MA;
        }
        const vbat = this._stepBatteryVoltage(signedMa, 0.5);
        this.batVbatMv = vbat;
        if (this.ctx.state !== ST_OFF && this.ctx.state !== ST_SHUTDOWN) {
          if (!this.therapyActive) {
            this.vddRefreshAccMs += 500;
            if (this.vddRefreshAccMs >= ADC_VDD_REFRESH_MS) {
              this.vddRefreshAccMs = 0;
              this._measureVddViaVbg(false);
            }
          }
          this.batAdcMv = this._sampleAdcGroupMv(vbat);
          if (this.batFilterReady) {
            this.batFilteredMv = batteryIirFilterMv(this.batFilteredMv, this.batAdcMv);
          }
        } else {
          this.batAdcMv = this._sampleAdcGroupMv(vbat);
        }

        // 严格同步 app_system.c:352-358：低压保护在 500ms 节拍用 MCU 实测 ADC 电压判定（8s 且 >=3 组压入 9% 红半格，15s 且 >=6 组自动关机）
        if (!this.infiniteBattery && this.batReady && !this.usbConnected && this.ctx.state !== ST_OFF && this.ctx.state !== ST_SHUTDOWN) {
          if (this.therapySettleMs > 0) {
            this.lowVoltActive = false;
            this.lowVoltSamples = 0;
          } else if (this.batAdcMv > 0 && this.batAdcMv < BATTERY_SHUTDOWN_MV) {
            if (!this.lowVoltActive) {
              this.lowVoltActive = true;
              this.lowVoltSinceMs = this.simMs;
              this.lowVoltSamples = 1;
              this._log(`检测到低压 (ADC ${this.batAdcMv} mV / 真值 ${this.batVbatMv} mV < 3200 mV)，开始计时`, 'warn');
            } else {
              this.lowVoltSamples = Math.min(255, this.lowVoltSamples + 1);
              const el = this.simMs - this.lowVoltSinceMs;
              if (el >= BATTERY_LOW_WARN_MS && this.lowVoltSamples >= 3 && this.batPct > 9) {
                this.batPct = 9;
                this.therapyAccumMas = 0;
                if (this.rebaseTargetPct <= 100 && this.batPct <= this.rebaseTargetPct) {
                  this.rebaseTargetPct = 0xFF;
                  this.rebaseStepS = 0;
                }
                this._log('连续低压 8 秒：强制压入 ≤9% 红半格预警', 'err');
              }
              if (el >= BATTERY_SHUTDOWN_CONFIRM_MS && this.lowVoltSamples >= 6) {
                this.batPct = 0;
                this.lowVoltActive = false;
                this.lowVoltSamples = 0;
                this.rebaseTargetPct = 0xFF;
                this.rebaseStepS = 0;
                this._log('连续低压 15 秒：触发低压保护关机！', 'err');
                this._shutdown();
                return;
              }
            }
          } else {
            this.lowVoltActive = false;
            this.lowVoltSamples = 0;
          }
        }
      }

      // 关机充电 10 秒亮屏超时
      if (this.ctx.state === ST_OFF && this.offChargeScreenActive &&
          (this.simMs - this.offChargeScreenSinceMs) >= OFF_CHARGE_SCREEN_MS) {
        this.offChargeScreenActive = false;
        this._powerOffTft();
        this._log('关机充电亮屏 10 秒结束，P51 断电熄屏并继续后台充电');
      }
    }

    _tick1000ms() {
      this._updateOutputs();

      // 治疗/老化倒计时
      if (this.ctx.state === ST_AGING) {
        this.ctx.aging_total_s += 1;
        if (this.ctx.aging_total_s >= AGING_MAX_TOTAL_SECONDS) {
          this._log('老化累计满 48 小时：自动安全关机并复原首开', 'warn');
          this._shutdown();
          return;
        }
        this.ctx.aging_screen_phase = (this.ctx.aging_screen_phase + 1) % 7;
        if (!this.ctx.aging_paused) {
          if (this.ctx.aging_remaining_s > 0) this.ctx.aging_remaining_s -= 1;
          if (this.ctx.aging_remaining_s === 0) {
            if (!this.ctx.aging_resting) {
              this.ctx.aging_resting = true;
              this.ctx.aging_remaining_s = AGING_REST_SECONDS;
              this._setTherapyActive(false);
              this._log(`老化段 [${AGING_STAGE_NAMES[this.ctx.aging_stage]}] 30min 结束，进入 3min 冷却`);
            } else {
              this.ctx.aging_stage = (this.ctx.aging_stage + 1) % 5;
              this.ctx.aging_resting = false;
              this.ctx.aging_remaining_s = AGING_RUN_SECONDS;
              this._setTherapyActive(true);
              this._log(`老化切换至段 ${this.ctx.aging_stage + 1}：${AGING_STAGE_NAMES[this.ctx.aging_stage]}`);
            }
          }
        }
      } else if (this.ctx.state === ST_RUNNING) {
        let allDone = true;
        for (let i = 0; i < CH_COUNT; i++) {
          if ((this.ctx.selected_mask & chMask(i)) && this.ctx.ch[i].state === CH_ACTIVE && this.ctx.ch[i].remaining_s > 0) {
            this.ctx.ch[i].remaining_s -= 1;
            if (this.ctx.ch[i].remaining_s === 0) {
              this.ctx.ch[i].state = CH_FINISHED;
              this._log(`通道 ${['590黄', '630红', '460蓝', '940红外'][i]} 倒计时结束`);
            } else {
              allDone = false;
            }
          }
        }
        if (allDone) {
          this._enterState(ST_COMPLETE);
          this._log('全部选中波长治疗完成！', 'ok');
        }
      }

      // 放电扣减（插 Type-C 时由 VBUS 直供不消耗电池；无限电量模式锁定 100%）
      // 治疗态：同步扣减真实电芯 SOC 与固件电量计；
      // 待机/关机 STOP 态：真实电芯按实板功耗（待机 25.44mA / STOP 35µA + 自放 125µA）持续消耗，固件记忆电量保持锁存（与真机一致）
      if (this.infiniteBattery) {
        this.trueSoc = 100;
        this.batPct = 100;
        this.batReady = true;
        this.therapyAccumMas = 0;
        this.lowVoltActive = false;
        this.lowVoltSamples = 0;
        this.zeroBatActive = false;
      } else if (!this.usbConnected) {
        const capMasPerPct = BATTERY_THERAPY_MAS_PER_PCT * REAL_CELL_CAPACITY_SCALE;
        if (this.therapyActive && this.currentMa > 0) {
          this.trueSoc = Math.max(0, this.trueSoc - (this.currentMa / capMasPerPct));
          if (this.batReady) {
            // 严格同步 bsp_power.c:896-932 Battery_TherapyConsume1s()
            if (this.batPct === 0) {
              this.therapyAccumMas = 0;
              this.rebaseTargetPct = 0xFF;
              this.rebaseStepS = 0;
            } else {
              this.therapyAccumMas += this.currentMa;
              while (this.therapyAccumMas >= BATTERY_THERAPY_MAS_PER_PCT && this.batPct > 0) {
                this.therapyAccumMas -= BATTERY_THERAPY_MAS_PER_PCT;
                this.batPct -= 1;
                if (this.rebaseTargetPct <= 100 && this.rebaseTargetPct > 0) this.rebaseTargetPct -= 1;
              }
              if (this.batPct === 0) {
                this.therapyAccumMas = 0;
                this.rebaseTargetPct = 0xFF;
                this.rebaseStepS = 0;
              } else if (this.rebaseTargetPct <= 100) {
                if (this.batPct <= this.rebaseTargetPct) {
                  this.rebaseTargetPct = 0xFF;
                  this.rebaseStepS = 0;
                } else {
                  this.rebaseStepS += 1;
                  if (this.rebaseStepS >= BATTERY_REBASE_STEP_SECONDS) {
                    this.rebaseStepS = 0;
                    this.batPct = this._limitOneCell(this.rebaseTargetPct);
                    if (this.batPct <= this.rebaseTargetPct) this.rebaseTargetPct = 0xFF;
                  }
                }
              }
            }
          }
        } else if (this.ctx.state === ST_OFF) {
          this.trueSoc = Math.max(0, this.trueSoc - (STOP_TOTAL_MA / capMasPerPct));
          if (this.forcedLowVoltageMv === null) {
            const v = this._stepBatteryVoltage(-STOP_TOTAL_MA, 1.0);
            this.batVbatMv = v;
            this.batAdcMv = this._sampleAdcGroupMv(v);
          }
        } else if (this.ctx.state !== ST_SHUTDOWN) {
          this.trueSoc = Math.max(0, this.trueSoc - (STANDBY_CURRENT_MA / capMasPerPct));
        }
      }

      // 严格同步 app_system.c:366-388：0% 5 秒自动关机与待机/暂停/完成无操作超时在 1000ms 节拍执行
      if ((this.ctx.state === ST_STANDBY || this.ctx.state === ST_PAUSED || this.ctx.state === ST_COMPLETE) &&
          !this.usbConnected && this.batReady && this.batPct === 0) {
        if (!this.zeroBatActive) {
          this.zeroBatActive = true;
          this.zeroBatSinceMs = this.simMs;
          this._log('0% 低电未充电：亮红半格提示 5 秒后自动关机', 'err');
        } else if ((this.simMs - this.zeroBatSinceMs) >= ZERO_BATTERY_SHUTDOWN_MS) {
          this.zeroBatActive = false;
          this._shutdown();
          return;
        }
      } else {
        this.zeroBatActive = false;
        const standbyTimeout = (this.ctx.unplug_timeout === 1) ? UNPLUG_TIMEOUT_MS : STANDBY_TIMEOUT_MS;
        if (this.ctx.state === ST_PAUSED &&
            (this.simMs - this.ctx.last_activity_ms) >= STANDBY_TIMEOUT_MS) {
          this._log(this.ctx.charging ? '开机充电暂停 3 分钟无操作：自动关机转后台充电' : '暂停 3 分钟无操作：自动关机', 'warn');
          this._shutdown();
          return;
        } else if (this.ctx.state === ST_STANDBY &&
                   (this.simMs - this.ctx.last_activity_ms) >= standbyTimeout) {
          this._log(
            this.ctx.unplug_timeout === 1 ? '拔电 1 分钟无操作：自动关机' :
            (this.ctx.charging ? '开机充电待机 3 分钟无操作：自动关机转后台充电' : '待机 3 分钟无操作：自动关机'),
            'warn'
          );
          this._shutdown();
          return;
        } else if (this.ctx.state === ST_COMPLETE &&
                   (this.simMs - this.ctx.last_activity_ms) >= COMPLETE_TIMEOUT_MS) {
          this._log('治疗完成 1 分钟无操作：自动关机');
          this._shutdown();
          return;
        }
      }

      // 延迟配置保存 & 5% 电量断点落盘（严格同步 service_store.c:426-455）
      if (this.ctx.config_dirty && this.ctx.state !== ST_AGING && this.ctx.state !== ST_BOOT &&
          this.ctx.state !== ST_RUNNING && this.ctx.state !== ST_SHUTDOWN && this.batReady) {
        this.pendingBatterySavePct = this.batPct;
      }
      this._flushNvm(false);
      if (this.batReady && this.ctx.state !== ST_AGING && this.ctx.state !== ST_BOOT && this.ctx.state !== ST_SHUTDOWN) {
        const saved = this.nvm.savedBatteryPct;
        const pct = this.batPct;
        const vbatMv = this.batFilterReady ? this.batFilteredMv : 0;
        const vbatOk = this.usbConnected || vbatMv === 0 || vbatMv >= STORE_BATTERY_CHECKPOINT_MIN_MV;
        if (vbatOk && saved !== pct) {
          const delta = (saved > 100) ? 100 : Math.abs(pct - saved);
          if (saved > 100 || delta >= STORE_BATTERY_CHECKPOINT_DELTA || pct === 0 || pct === 100 ||
              (pct < STORE_BATTERY_LOW_WARN_PCT && saved >= STORE_BATTERY_LOW_WARN_PCT)) {
            this.pendingBatterySavePct = pct;
            this._flushNvm(true);
          }
        }
      }
    }

    // 严格同步 bsp_power.c:589-608 & 972-1044：空白机首次插电单组 OCV 与常规 3 组中位数滤波建电/换电解锁
    _stepAdcSampling(dt) {
      if (this.infiniteBattery) return;
      if (this.initOcvHoldoff) {
        if (!this.usbConnected || this.batReady) {
          this.initOcvHoldoff = false;
          this._updatePowerRails();
          return;
        }
        this.initOcvElapsedMs += dt;
        if (this.initOcvElapsedMs >= (ADC_INIT_OCV_DELAY_MS + ADC_INIT_OCV_SAMPLE_MS)) {
          const vddMv = this._measureVddViaVbg(true);
          const mv = this._sampleAdcGroupMv(this.batVbatMv);
          this.batAdcMv = mv;
          this.batFilteredMv = mv;
          this.batFilterReady = true;
          this.adcStartDelayMs = 0;
          this.adcMedianSampleMs = 0;
          this.batPct = voltageToPct(mv);
          this.batReady = true;
          this.therapyAccumMas = 0;
          this.rebaseTargetPct = 0xFF;
          this.rebaseStepS = 0;
          this.initOcvDone = true;
          this.initOcvHoldoff = false;
          this._updatePowerRails();
          this._log(`零电流 OCV 单组采集完成：${this.batPct}% (真值 ${this.batVbatMv} mV → ADC ${mv} mV，VDD=${vddMv}mV)，开启 Q7/ETA7014 开始充电`, 'ok');
        } else if (this.initOcvElapsedMs >= BATTERY_INIT_OCV_TIMEOUT_MS) {
          this.initOcvDone = true;
          this.initOcvHoldoff = false;
          this._updatePowerRails();
          this._log('首次插电 OCV 采样超时 (3.5s)，按兜底流程恢复充电', 'warn');
        }
        return;
      }

      if (!this.batFilterReady && (this.ctx.state !== ST_OFF || this.usbConnected)) {
        if (this.adcStartDelayMs > 0) {
          this.adcStartDelayMs = Math.max(0, this.adcStartDelayMs - dt);
          return;
        }
        this.adcMedianSampleMs = Math.max(0, this.adcMedianSampleMs - dt);
        if (this.adcMedianSampleMs <= 0) {
          const res = this._sampleBootOcvMedianMv(this.batVbatMv);
          this.batAdcMv = res.medianMv;
          this.batFilteredMv = res.medianMv;
          this.batFilterReady = true;
          if (!this.batReady) {
            this.batPct = voltageToPct(res.medianMv);
            this.batReady = true;
            this.initOcvDone = true;
            this.therapyAccumMas = 0;
            this.rebaseTargetPct = 0xFF;
            this.rebaseStepS = 0;
            this._log(`首次开机 OCV 建电完成：${this.batPct}% (真值 ${this.batVbatMv} mV → ADC ${res.medianMv} mV，3组[${res.groups.join('/')}]，VDD=${res.vddMv}mV)`, 'ok');
          } else if (this.batPct === 0 && this.batFilteredMv >= BATTERY_ZERO_UNLOCK_MV && !this.usbConnected) {
            this.batPct = voltageToPct(this.batFilteredMv);
            this.therapyAccumMas = 0;
            this.rebaseTargetPct = 0xFF;
            this.rebaseStepS = 0;
            this._log(`触发 0% 换电解锁 (>=3.60V)：3 组中位数重建电量 ${this.batPct}% (ADC ${this.batFilteredMv} mV)`, 'ok');
          }
          this._updatePowerRails();
        }
      }
    }

    // 虚拟时间推进（支持任意高倍率子步不丢帧、不漏超时）
    step(dtRealMs) {
      this.realMs += dtRealMs;

      // TFT 上电初始化按真实视觉时间推进 (0~160ms 背光先亮，160ms 发送 0x29 出图)
      if (this.tftInitActive) {
        this.tftInitElapsedMs += dtRealMs;
        if (this.tftInitElapsedMs >= TFT_DISPLAY_ON_MS) {
          this.tftInitActive = false;
          this.tftDisplayOn = true;
        }
      }

      // LED1 闪烁按视觉真实时间节奏（避免 ×600 时闪烁变成高频噪点）
      this._blinkTicks += dtRealMs;
      if (this._blinkTicks >= 250) {
        this._blinkTicks %= 250;
        this.blinkPhase ^= 1;
      }
      this._fastBlinkTicks += dtRealMs;
      if (this._fastBlinkTicks >= 100) {
        this._fastBlinkTicks %= 100;
        this.fastBlinkPhase ^= 1;
      }

      if (this.paused) {
        this._updateIndicatorMode();
        return;
      }

      let remainingSimMs = dtRealMs * this.speed;
      // 关机无插电 STOP 深度休眠态 / 满充稳态支持任意倍率 O(1) 精确推进，无需空转循环
      if (this.ctx.state === ST_OFF && !this.usbConnected && !this.tftInitActive && !this.offChargeScreenActive) {
        this._advanceOffStopSleepMs(remainingSimMs, false);
        this._persistCellSoc();
        this._updateOutputs();
        this._updateIndicatorMode();
        return;
      }
      if (this._canFastForwardFullCharge()) {
        this._advanceSteadyChargeFullMs(remainingSimMs, false);
        this._persistCellSoc();
        this._updateOutputs();
        this._updateIndicatorMode();
        return;
      }
      // 单帧上限 2000 步 × 500ms = 1,000,000ms，确保 10,000× @ 20fps (50ms -> 500,000ms) 零时间丢失
      const maxStepsPerFrame = 2000;
      let steps = 0;
      const chunk = (remainingSimMs > 50000) ? 500 : 100;

      while (remainingSimMs > 0 && steps < maxStepsPerFrame) {
        if (this.ctx.state === ST_OFF && !this.usbConnected && !this.tftInitActive && !this.offChargeScreenActive) {
          this._advanceOffStopSleepMs(remainingSimMs, false);
          remainingSimMs = 0;
          break;
        }
        if (this._canFastForwardFullCharge()) {
          this._advanceSteadyChargeFullMs(remainingSimMs, false);
          remainingSimMs = 0;
          break;
        }
        const dt = Math.min(remainingSimMs, chunk);
        this.simMs += dt;
        remainingSimMs -= dt;
        steps++;

        this._stepAdcSampling(dt);

        this._acc500ms += dt;
        while (this._acc500ms >= 500) {
          this._acc500ms -= 500;
          this._tick500ms();
        }
        this._acc1000ms += dt;
        while (this._acc1000ms >= 1000) {
          this._acc1000ms -= 1000;
          this._tick1000ms();
        }
      }

      this._persistCellSoc();
      this._updateOutputs();
      this._updateIndicatorMode();
    }

    // 关机 STOP 深度休眠 O(1) 精确耗电推进（MCU 停机、Flash 记忆保持不变，电芯按 35uA 休眠 + 125uA 自放真实消耗）
    _advanceOffStopSleepMs(ms, logSummary) {
      if (ms <= 0) return;
      const prevSoc = this.trueSoc;
      this.simMs += ms;
      if (!this.infiniteBattery && !this.usbConnected) {
        const capMasPerPct = BATTERY_THERAPY_MAS_PER_PCT * REAL_CELL_CAPACITY_SCALE;
        const dtSec = ms / 1000;
        const drainPct = (STOP_TOTAL_MA * dtSec) / capMasPerPct;
        this.trueSoc = Math.max(0, this.trueSoc - drainPct);
        if (this.forcedLowVoltageMv === null) {
          // 关机休眠期间二阶 RC 极化按真实指数时间常数（45s / 20min）自然弛豫
          const v = this._stepBatteryVoltage(-STOP_TOTAL_MA, dtSec);
          this.batVbatMv = v;
          this.batAdcMv = this._sampleAdcGroupMv(v);
          this.batFilteredMv = this.batAdcMv;
        }
        if (logSummary && ms >= 3600000) {
          const days = ms / 86400000;
          const drainMah = STOP_TOTAL_MA * (ms / 3600000);
          const spanLabel = days >= 1 ? `${days.toFixed(days >= 10 ? 0 : 1)} 天` : `${(ms / 3600000).toFixed(1)} 小时`;
          this._log(
            `关机 STOP 搁置 ${spanLabel}：静态 ${STOP_QUIESCENT_UA}µA + 自放 ${CELL_SELF_DISCHARGE_UA}µA，耗电 ${drainMah.toFixed(1)} mAh，` +
            `真实 SOC ${prevSoc.toFixed(2)}% → ${this.trueSoc.toFixed(2)}% (${this.batVbatMv} mV，Flash 记忆仍为 ${this.nvm.savedBatteryPct <= 100 ? this.nvm.savedBatteryPct + '%' : '无'})`
          );
        }
      }
    }

    // 判断是否已进入“插电满充稳态”（所有状态变量不再变化，可 O(1) 精确推进任意时长）
    _canFastForwardFullCharge() {
      return this.chargeActive &&
        this.p37Full &&
        this.batReady &&
        this.batPct === 100 &&
        this.trueSoc >= 99.95 &&
        !this.offChargeScreenActive &&
        !this.initOcvHoldoff &&
        !this.ctx.config_dirty &&
        this.pendingBatterySavePct > 100 &&
        this.nvm.savedBatteryPct === 100 &&
        ((this.simMs - this.bootStartedMs) >= UI_CHARGE_LED1_BOOT_DELAY_MS) &&
        (this.ctx.state === ST_OFF || this.ctx.state === ST_STANDBY || this.ctx.state === ST_PAUSED);
    }

    // 插电满充稳态 O(1) 精确推进（维持 100% 满充，二阶 RC 极化自然弛豫至静置平衡）
    _advanceSteadyChargeFullMs(ms, logSummary) {
      if (ms <= 0) return;
      this.simMs += ms;
      this.chargeLastMs = this.simMs;
      this.trueSoc = 100;
      this.batPct = 100;
      if (this.forcedLowVoltageMv === null) {
        const v = this._stepBatteryVoltage(0, ms / 1000);
        this.batVbatMv = v;
        this.batAdcMv = this._sampleAdcGroupMv(v);
        this.batFilteredMv = this.batAdcMv;
      }
      if (logSummary && ms >= 3600000) {
        const days = ms / 86400000;
        const spanLabel = days >= 1 ? `${days.toFixed(days >= 10 ? 0 : 1)} 天` : `${(ms / 3600000).toFixed(1)} 小时`;
        this._log(`插电满充稳态维持 ${spanLabel}：电量保持 100%，Vbat ${this.batVbatMv} mV (LED1 常亮)`);
      }
    }

    stepManualMs(ms) {
      const wasPaused = this.paused;
      const oldSpeed = this.speed;
      this.paused = false;
      this.speed = 1;
      // 同步推进 TFT 上电与首次 OCV 采样定时器，避免暂停单步时画面/建电卡死
      if (this.tftInitActive) {
        this.tftInitElapsedMs += ms;
        if (this.tftInitElapsedMs >= TFT_DISPLAY_ON_MS) {
          this.tftInitActive = false;
          this.tftDisplayOn = true;
        }
      }
      this.realMs += ms;
      // 若当前已处于无充电 STOP 休眠态或满充稳态，直接 O(1) 精确计算任意时长（支持 +1天 / +30天 秒级完成）
      if (this.ctx.state === ST_OFF && !this.usbConnected && !this.offChargeScreenActive) {
        this._advanceOffStopSleepMs(ms, true);
        this._persistCellSoc();
        this.paused = wasPaused;
        this.speed = oldSpeed;
        this._updateOutputs();
        this._updateIndicatorMode();
        return;
      }
      if (this._canFastForwardFullCharge()) {
        this._advanceSteadyChargeFullMs(ms, true);
        this._persistCellSoc();
        this.paused = wasPaused;
        this.speed = oldSpeed;
        this._updateOutputs();
        this._updateIndicatorMode();
        return;
      }
      // 否则按 500ms 步长完整推进；一旦中途进入无充电 ST_OFF 或满充稳态，剩余时间立即切入 O(1) 快进
      let left = ms;
      let steps = 0;
      const maxManualSteps = 400000; // 覆盖 >55 小时精细步进（足够完整跑完 48h 老化后自动关机并切入 O(1) 快进）
      while (left > 0 && steps < maxManualSteps) {
        if (this.ctx.state === ST_OFF && !this.usbConnected && !this.offChargeScreenActive) {
          this._advanceOffStopSleepMs(left, true);
          left = 0;
          break;
        }
        if (this._canFastForwardFullCharge()) {
          this._advanceSteadyChargeFullMs(left, true);
          left = 0;
          break;
        }
        const dt = Math.min(left, 500);
        this.simMs += dt;
        left -= dt;
        steps++;
        this._stepAdcSampling(dt);
        this._acc500ms += dt;
        while (this._acc500ms >= 500) { this._acc500ms -= 500; this._tick500ms(); }
        this._acc1000ms += dt;
        while (this._acc1000ms >= 1000) { this._acc1000ms -= 1000; this._tick1000ms(); }
      }
      this._persistCellSoc();
      this.paused = wasPaused;
      this.speed = oldSpeed;
      this._updateOutputs();
      this._updateIndicatorMode();
    }

    // 生成供 160x160 TFT 渲染器使用的完整状态快照 (1:1 对应 app_ui.c Ui_BuildScreenState)
    getScreenState() {
      const ctx = this.ctx;
      const isOff = (ctx.state === ST_OFF || ctx.state === ST_SHUTDOWN);
      const isOffCharge = (ctx.state === ST_OFF && this.usbConnected && this.offChargeScreenActive);

      if ((isOff && !isOffCharge) || !this.tftPowerOn) {
        return { page: 'OFF', backlightOn: false, displayOn: false, screenOn: false };
      }

      // 0 ~ 160ms: P51 背光已亮，GC9D01N 在 50~150ms 期间通过 6MHz SPI 静默将首帧写入 GRAM，160ms 发送 0x29 出图
      const contentState = this._buildVisibleScreenState(isOffCharge);
      if (!this.tftDisplayOn) {
        return {
          page: 'TFT_INIT',
          backlightOn: true,
          displayOn: false,
          screenOn: false,
          tftInitElapsedMs: this.tftInitElapsedMs,
          pendingState: contentState
        };
      }
      return contentState;
    }

    _buildVisibleScreenState(isOffCharge) {
      const ctx = this.ctx;

      if (isOffCharge) {
        let cells = 4;
        if (!(ctx.charge_full || (this.batReady && this.batPct >= 100))) {
          let base = 0;
          if (this.batReady) {
            if (this.batPct < 10) base = 0;
            else if (this.batPct < 35) base = 1;
            else if (this.batPct < 55) base = 2;
            else base = 3;
          }
          const span = 5 - base;
          cells = base + (Math.floor(this.realMs / 400) % span);
        }
        return {
          page: 'OFF_CHARGE',
          backlightOn: true,
          displayOn: true,
          screenOn: true,
          offChargeCells: cells,
          batteryPct: this.batPct,
          chargeFull: ctx.charge_full
        };
      }

      let agingScreen = UI_AGING_SCREEN_NONE;
      if (ctx.state === ST_AGING) {
        if (ctx.aging_screen_phase < 3) agingScreen = UI_AGING_SCREEN_NORMAL;
        else agingScreen = UI_AGING_SCREEN_YELLOW + (ctx.aging_screen_phase - 3);
      }

      let chargingMode = 0;
      if ((ctx.state === ST_RUNNING || ctx.state === ST_AGING) && this.usbConnected) chargingMode = 1; // 黄色禁充插头
      else if (ctx.charging) chargingMode = 2; // 绿色充电格

      const batteryPctOrPhase = this.batReady ? this.batPct : (Math.floor(this.realMs / 250) % 5);

      if (ctx.state === ST_AGING) {
        const mask = (ctx.aging_resting || ctx.aging_paused) ? 0 : AGING_STAGE_MASK[ctx.aging_stage];
        return {
          page: 'AGING',
          backlightOn: true,
          displayOn: true,
          screenOn: true,
          agingScreen,
          selectedMask: mask,
          editingCh: CH_NONE,
          displaySeconds: ctx.aging_remaining_s,
          batteryReady: this.batReady,
          batteryPct: batteryPctOrPhase,
          chargingMode,
          chState: [0, 1, 2, 3].map(i => (mask & chMask(i)) ? CH_ACTIVE : CH_DISABLED),
          chIntensity: [0, 1, 2, 3].map(i => (mask & chMask(i)) ? 3 : 0),
          chTimeLevel: [0, 1, 2, 3].map(i => (mask & chMask(i)) ? 4 : 0)
        };
      }

      const useRemaining = (ctx.state === ST_RUNNING || ctx.state === ST_COMPLETE || ctx.state === ST_PAUSED);
      let displayCh = CH_NONE;
      let maxConfig = 0, maxConfigCh = CH_NONE, maxRemaining = 0;
      for (let i = 0; i < CH_COUNT; i++) {
        if ((ctx.selected_mask & chMask(i)) === 0) continue;
        if (displayCh >= CH_COUNT) displayCh = i;
        if (ctx.ch[i].config.duration_min >= maxConfig) {
          maxConfig = ctx.ch[i].config.duration_min;
          maxConfigCh = i;
        }
        if (ctx.ch[i].remaining_s > maxRemaining) maxRemaining = ctx.ch[i].remaining_s;
      }
      if (ctx.active_ch < CH_COUNT && (ctx.selected_mask & chMask(ctx.active_ch))) displayCh = ctx.active_ch;
      else if (!useRemaining && maxConfigCh < CH_COUNT) displayCh = maxConfigCh;

      const editingCh = ((ctx.state === ST_STANDBY || ctx.state === ST_PAUSED) &&
                         ctx.active_ch < CH_COUNT && (ctx.selected_mask & chMask(ctx.active_ch)))
        ? ctx.active_ch : CH_NONE;

      let displaySeconds = 0;
      if (useRemaining) {
        if (ctx.state === ST_PAUSED && this.pauseChannelView && editingCh < CH_COUNT) {
          displaySeconds = ctx.ch[editingCh].remaining_s;
        } else {
          displaySeconds = maxRemaining;
        }
      } else if (displayCh < CH_COUNT) {
        displaySeconds = ctx.ch[displayCh].config.duration_min * 60;
      }

      const pageNames = {
        [ST_STANDBY]: editingCh < CH_COUNT ? 'SETTING' : 'STANDBY',
        [ST_RUNNING]: 'RUNNING',
        [ST_PAUSED]: 'PAUSED',
        [ST_COMPLETE]: 'COMPLETE'
      };

      return {
        page: ctx.charging ? 'CHARGING' : (pageNames[ctx.state] || 'STANDBY'),
        backlightOn: true,
        displayOn: true,
        screenOn: true,
        agingScreen: UI_AGING_SCREEN_NONE,
        selectedMask: ctx.selected_mask,
        editingCh,
        displaySeconds,
        batteryReady: this.batReady,
        batteryPct: batteryPctOrPhase,
        debugBatteryPct: this.debugBatteryPct,
        chargingMode,
        chState: ctx.ch.map(c => c.state),
        chIntensity: ctx.ch.map(c => (c.state === CH_FINISHED) ? 0 : c.config.intensity),
        chTimeLevel: ctx.ch.map(c => durationLevel(c.config.duration_min))
      };
    }
  }

  global.DLM_SIM = global.DLM_SIM || {};
  global.DLM_SIM.CONST = {
    CH_YELLOW, CH_RED, CH_BLUE, CH_NIR_940, CH_COUNT, CH_NONE,
    CH_DISABLED, CH_SELECTED, CH_ACTIVE, CH_FINISHED,
    ST_OFF, ST_BOOT, ST_STANDBY, ST_RUNNING, ST_PAUSED, ST_COMPLETE, ST_AGING, ST_FAULT, ST_SHUTDOWN,
    STATE_NAMES, AGING_STAGE_NAMES,
    UI_AGING_SCREEN_NONE, UI_AGING_SCREEN_NORMAL, UI_AGING_SCREEN_YELLOW,
    UI_AGING_SCREEN_BLUE, UI_AGING_SCREEN_RED, UI_AGING_SCREEN_WHITE,
    STOP_QUIESCENT_UA, CELL_SELF_DISCHARGE_UA, STOP_TOTAL_MA, STANDBY_CURRENT_MA,
    IND_MODE_OFF, IND_MODE_ON, IND_MODE_BLINK, IND_MODE_FAST_BLINK
  };
  global.DLM_SIM.FirmwareCore = FirmwareCore;
})(window);

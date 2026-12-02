/**
 * Main Application Controller & AR Modular Patch Renderer
 * 負責串接 WebGL2 邊緣著色器、電腦視覺物件追蹤、模組化合成器與互動桌面 UI
 */
(function () {
  const glCanvas = document.getElementById('gl-canvas');
  const arCanvas = document.getElementById('ar-canvas');
  const arCtx = arCanvas.getContext('2d');
  const scopeCanvas = document.getElementById('scope-canvas');
  const scopeCtx = scopeCanvas.getContext('2d');

  const shader = new window.ShaderRenderer(glCanvas);
  const vision = new window.VisionEngine();
  const synth = new window.ModularSynthEngine();

  const video = document.createElement('video');
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;

  let cameraActive = false;
  let running = false;
  let reachRatio = 0.46; // 節點自動連線距離比例
  let pulseParticles = []; // 沿電線流動的能量脈衝粒子
  let frameHistory = [];

  // 滑鼠互動狀態 (拖曳與滾輪旋轉虛擬物件)
  let draggingProp = null;
  let hoveredProp = null;

  function resizeAll() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    shader.resize(w, h);
    arCanvas.width = w;
    arCanvas.height = h;
  }
  window.addEventListener('resize', resizeAll);
  resizeAll();

  // --- 啟動流程 (支援真實攝影機模式 與 免鏡頭虛擬沙盒模式) ---
  async function startApp(useWebcam) {
    synth.init();
    if (synth.ctx && synth.ctx.state === 'suspended') {
      await synth.ctx.resume();
    }

    if (useWebcam) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'environment' },
          audio: false,
        });
        video.srcObject = stream;
        await video.play();
        cameraActive = true;
        document.getElementById('cam-status').textContent = 'WEBCAM LIVE';
      } catch (err) {
        console.warn('Webcam unavailable, switching to Virtual Desk Mode:', err.message);
        cameraActive = false;
        document.getElementById('cam-status').textContent = 'VIRTUAL SANDBOX';
        seedDefaultDeskProps();
      }
    } else {
      cameraActive = false;
      document.getElementById('cam-status').textContent = 'VIRTUAL SANDBOX';
      seedDefaultDeskProps();
    }

    document.getElementById('launch-modal').style.display = 'none';
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  function seedDefaultDeskProps() {
    if (vision.virtualProps.length > 0) return;
    vision.spawnVirtualProp('mug', 0.34, 0.52);
    vision.spawnVirtualProp('pen', 0.53, 0.42);
    vision.spawnVirtualProp('paper', 0.66, 0.58);
  }

  // --- UI 控制項綁定 ---
  document.getElementById('btn-start-cam').addEventListener('click', () => startApp(true));
  document.getElementById('btn-start-sim').addEventListener('click', () => startApp(false));

  const btnCalibrate = document.getElementById('btn-calibrate');
  btnCalibrate.addEventListener('click', () => {
    if (!cameraActive) return;
    if (!vision.hasBgCalibration) {
      vision.calibrateBackground(video);
      btnCalibrate.classList.add('active');
      btnCalibrate.textContent = 'BG LOCKED (重設背景)';
    } else {
      vision.clearCalibration();
      btnCalibrate.classList.remove('active');
      btnCalibrate.textContent = 'CALIBRATE DESK (擷取空桌面)';
    }
  });

  const btnMirror = document.getElementById('btn-mirror');
  btnMirror.addEventListener('click', () => {
    vision.mirrorCam = !vision.mirrorCam;
    shader.mirror = vision.mirrorCam;
    btnMirror.classList.toggle('active', vision.mirrorCam);
  });

  const btnRec = document.getElementById('btn-rec');
  btnRec.addEventListener('click', () => {
    const rec = synth.toggleRecording();
    btnRec.classList.toggle('recording', rec);
    btnRec.textContent = rec ? 'STOP & SAVE (.WEBM)' : 'REC PERFORMANCE';
  });

  // 左側視覺參數滑桿
  const bindSlider = (id, valId, cb) => {
    const el = document.getElementById(id);
    const vEl = document.getElementById(valId);
    el.addEventListener('input', (e) => {
      if (vEl) vEl.textContent = e.target.value;
      cb(parseFloat(e.target.value));
    });
  };

  bindSlider('sl-thresh', 'val-thresh', (v) => {
    vision.edgeThreshold = v;
    shader.threshold = v / 200;
  });
  bindSlider('sl-minsize', 'val-minsize', (v) => {
    vision.minCells = v;
  });
  bindSlider('sl-reach', 'val-reach', (v) => {
    reachRatio = v / 100;
  });
  bindSlider('sl-smooth', 'val-smooth', (v) => {
    vision.smoothing = v / 100;
  });

  document.getElementById('sel-shader').addEventListener('change', (e) => {
    shader.mode = parseInt(e.target.value, 10);
  });

  // 虛擬桌面道具生成按鈕
  document.querySelectorAll('[data-spawn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      vision.spawnVirtualProp(btn.getAttribute('data-spawn'));
    });
  });

  document.getElementById('btn-clear-props').addEventListener('click', () => {
    vision.clearVirtualProps();
  });

  // 右側聲音合成器參數
  document.getElementById('sel-scale').addEventListener('change', (e) => {
    synth.setScale(e.target.value);
  });
  bindSlider('sl-bpm', 'val-bpm', (v) => synth.setBpm(v));
  bindSlider('sl-vol', 'val-vol', (v) => synth.setMasterVolume(v / 100));
  bindSlider('sl-reverb', 'val-reverb', (v) => synth.setReverbMix(v / 100));
  bindSlider('sl-delay', 'val-delay', (v) => synth.setDelayMix(v / 100));
  bindSlider('sl-fm', 'val-fm', (v) => synth.setFmDepth(v));
  bindSlider('sl-drone', 'val-drone', (v) => synth.setDroneLevel(v / 100));

  // --- 桌面滑鼠互動 (拖曳擺放、滾輪旋轉旋鈕角度、雙擊移除) ---
  function findPropAt(clientX, clientY) {
    const nx = clientX / arCanvas.width;
    const ny = clientY / arCanvas.height;
    for (let i = vision.virtualProps.length - 1; i >= 0; i--) {
      const p = vision.virtualProps[i];
      if (Math.hypot(p.normX - nx, p.normY - ny) < p.radius * 1.25) {
        return p;
      }
    }
    return null;
  }

  arCanvas.addEventListener('mousedown', (e) => {
    const p = findPropAt(e.clientX, e.clientY);
    if (p) {
      draggingProp = p;
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (draggingProp) {
      draggingProp.normX = Math.max(0.05, Math.min(0.95, e.clientX / arCanvas.width));
      draggingProp.normY = Math.max(0.08, Math.min(0.92, e.clientY / arCanvas.height));
    } else {
      hoveredProp = findPropAt(e.clientX, e.clientY);
      arCanvas.style.cursor = hoveredProp ? 'grab' : 'crosshair';
    }
  });

  window.addEventListener('mouseup', () => {
    draggingProp = null;
  });

  arCanvas.addEventListener('wheel', (e) => {
    const p = draggingProp || findPropAt(e.clientX, e.clientY);
    if (p) {
      e.preventDefault();
      p.angle += e.deltaY * 0.003;
      if (p.angle > Math.PI / 2) p.angle -= Math.PI;
      if (p.angle < -Math.PI / 2) p.angle += Math.PI;
    }
  }, { passive: false });

  arCanvas.addEventListener('dblclick', (e) => {
    const p = findPropAt(e.clientX, e.clientY);
    if (p) {
      vision.virtualProps = vision.virtualProps.filter((item) => item.id !== p.id);
    }
  });

  // 鍵盤快捷鍵
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && running && cameraActive) {
      e.preventDefault();
      btnCalibrate.click();
    } else if (e.key === '1') vision.spawnVirtualProp('mug');
    else if (e.key === '2') vision.spawnVirtualProp('pen');
    else if (e.key === '3') vision.spawnVirtualProp('paper');
    else if (e.key === '4') vision.spawnVirtualProp('crystal');
  });

  // --- 繪製聲波耦合電弧線 (Audio-Modulated Patch Cord) ---
  function drawAudioPatchCord(x1, y1, x2, y2, closeness, timeData, timestamp) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;

    const nx = -dy / dist;
    const ny = dx / dist;
    const segments = 28;

    arCtx.save();
    arCtx.beginPath();
    arCtx.moveTo(x1, y1);

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const bx = x1 + dx * t;
      const by = y1 + dy * t;
      // 兩端收斂的視窗函數 (Hanning window)
      const env = Math.sin(t * Math.PI);
      const waveIdx = Math.floor(t * (timeData ? timeData.length - 1 : 0));
      const sample = timeData ? (timeData[waveIdx] - 128) / 128 : Math.sin(t * 12 + timestamp * 0.01);
      const amp = sample * 26 * closeness * env;

      arCtx.lineTo(bx + nx * amp, by + ny * amp);
    }
    arCtx.lineTo(x2, y2);

    const alpha = Math.min(1, 0.25 + closeness * 0.75);
    arCtx.strokeStyle = `rgba(0, 245, 212, ${alpha})`;
    arCtx.lineWidth = 1.5 + closeness * 2.5;
    arCtx.shadowColor = '#00f5d4';
    arCtx.shadowBlur = 12 * closeness;
    arCtx.stroke();

    // 中心距離與調變百分比標籤
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    arCtx.shadowBlur = 0;
    arCtx.fillStyle = 'rgba(5, 10, 18, 0.8)';
    arCtx.fillRect(mx - 28, my - 8, 56, 15);
    arCtx.font = '9px monospace';
    arCtx.fillStyle = '#ffbe0b';
    arCtx.textAlign = 'center';
    arCtx.fillText(`VIBE ${(closeness * 100).toFixed(0)}%`, mx, my + 3);
    arCtx.restore();
  }

  // --- 繪製個別實體／虛擬音軌節點 (Rotary Synth Node HUD) ---
  function drawSynthNode(n, W, H, timestamp) {
    const cx = n.normX * W;
    const cy = n.normY * H;
    const r = Math.max(32, n.radius * Math.min(W, H));
    const color = n.color || '#00f5d4';

    arCtx.save();
    arCtx.translate(cx, cy);

    // 1. 外層發光聲納圈
    const pulse = 1 + 0.05 * Math.sin(timestamp * 0.007 + n.id);
    arCtx.beginPath();
    arCtx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    arCtx.strokeStyle = color;
    arCtx.lineWidth = 2;
    arCtx.shadowColor = color;
    arCtx.shadowBlur = 14;
    arCtx.stroke();

    // 2. 旋轉主軸指針環 (即時反映桌上筆/物品的擺放旋轉角度 θ)
    arCtx.save();
    arCtx.rotate(n.angle);
    arCtx.beginPath();
    arCtx.arc(0, 0, r * 0.74, -Math.PI * 0.7, Math.PI * 0.7);
    arCtx.setLineDash([4, 5]);
    arCtx.strokeStyle = '#e2e8f0';
    arCtx.lineWidth = 1.5;
    arCtx.stroke();
    arCtx.setLineDash([]);

    // 旋鈕指示指針
    arCtx.beginPath();
    arCtx.moveTo(0, 0);
    arCtx.lineTo(r * 0.95, 0);
    arCtx.strokeStyle = '#ffbe0b';
    arCtx.lineWidth = 2.5;
    arCtx.stroke();
    arCtx.restore();

    // 3. 中心準星
    arCtx.beginPath();
    arCtx.arc(0, 0, 4, 0, Math.PI * 2);
    arCtx.fillStyle = '#ffffff';
    arCtx.fill();

    // 4. 節點資訊面板 (角色、音名、頻率、旋鈕角度)
    const deg = Math.round((n.angle * 180) / Math.PI);
    const labelX = r + 10;
    arCtx.shadowBlur = 0;
    arCtx.fillStyle = 'rgba(6, 11, 20, 0.82)';
    arCtx.strokeStyle = color;
    arCtx.lineWidth = 1;
    arCtx.fillRect(labelX, -26, 112, 50);
    arCtx.strokeRect(labelX, -26, 112, 50);

    arCtx.font = 'bold 10px monospace';
    arCtx.fillStyle = color;
    arCtx.fillText(`[${n.role}] #${String(n.id).padStart(2, '0')}`, labelX + 6, -13);

    arCtx.font = 'bold 12px monospace';
    arCtx.fillStyle = '#ffffff';
    arCtx.fillText(`${n.noteName} (${n.freq.toFixed(0)}Hz)`, labelX + 6, 3);

    arCtx.font = '10px monospace';
    arCtx.fillStyle = '#94a3b8';
    arCtx.fillText(`ROT: ${deg >= 0 ? '+' : ''}${deg}°`, labelX + 6, 17);

    arCtx.restore();
  }

  // --- 右側面板即時示波器與頻譜儀 ---
  function drawMasterScope() {
    const sw = scopeCanvas.width;
    const sh = scopeCanvas.height;
    scopeCtx.fillStyle = '#04070d';
    scopeCtx.fillRect(0, 0, sw, sh);

    if (!synth.active || !synth.freqData || !synth.timeData) return;

    // 頻譜柱狀圖
    const bins = 40;
    const barW = sw / bins;
    scopeCtx.fillStyle = 'rgba(0, 245, 212, 0.22)';
    for (let i = 0; i < bins; i++) {
      const val = synth.freqData[i] / 255;
      const bh = val * sh;
      scopeCtx.fillRect(i * barW, sh - bh, barW - 1, bh);
    }

    // 實際音訊波形線
    scopeCtx.beginPath();
    const len = synth.timeData.length;
    for (let i = 0; i < len; i++) {
      const x = (i / (len - 1)) * sw;
      const y = (synth.timeData[i] / 255) * sh;
      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.strokeStyle = '#00f5d4';
    scopeCtx.lineWidth = 1.5;
    scopeCtx.stroke();
  }

  // --- 更新底部音軌節點狀態列 ---
  function updateBottomStrip(nodes, connections, fps) {
    document.getElementById('metric-nodes').textContent = nodes.length;
    document.getElementById('metric-cables').textContent = connections.length;
    document.getElementById('metric-fps').textContent = fps;

    const strip = document.getElementById('node-strip');
    if (nodes.length === 0) {
      strip.innerHTML = '<span style="font-size:11px;color:#64748b;">桌面上尚無偵測物品 — 請在鏡頭前擺放馬克杯、筆或點擊左側新增虛擬桌面道具</span>';
      return;
    }

    strip.innerHTML = nodes
      .map(
        (n) => `
      <div class="node-chip">
        <span class="role-badge" style="background:${n.color}">${n.role}</span>
        <strong>${n.noteName}</strong>
        <span style="color:#94a3b8">${n.freq.toFixed(0)}Hz</span>
      </div>`
      )
      .join('');
  }

  // --- 主執行迴圈 ---
  function loop(timestamp) {
    if (!running) return;

    frameHistory.push(timestamp);
    while (frameHistory.length > 0 && frameHistory[0] < timestamp - 1000) {
      frameHistory.shift();
    }

    const W = arCanvas.width;
    const H = arCanvas.height;

    // 1. 執行電腦視覺追蹤與虛擬道具合成
    const nodes = vision.processFrame(video, cameraActive);

    // 2. 建立節點距離耦合連線 (Modular Patch Cords)
    const maxDist = Math.min(W, H) * reachRatio;
    const connections = [];

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const x1 = a.normX * W;
        const y1 = a.normY * H;
        const x2 = b.normX * W;
        const y2 = b.normY * H;
        const d = Math.hypot(x2 - x1, y2 - y1);

        if (d < maxDist) {
          connections.push({
            a,
            b,
            x1,
            y1,
            x2,
            y2,
            closeness: 1.0 - d / maxDist,
          });
        }
      }
    }

    // 3. 同步更新 Web Audio 模組化合成器與步進音序器
    const audioMetrics = synth.sync(nodes, connections, timestamp);

    // 若觸發 16 分音符節拍，產生沿連線傳遞的訊號光點
    if (audioMetrics.clockBeat && connections.length > 0) {
      const c = connections[synth.stepIndex % connections.length];
      pulseParticles.push({ x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2, t: 0 });
    }

    // 4. WebGL2 GPU 渲染桌面邊緣偵測畫面
    shader.render(vision.compositeCanvas, timestamp * 0.001, audioMetrics.bass, audioMetrics.high);

    // 5. 繪製 AR 擴增實境合成器疊加層
    arCtx.clearRect(0, 0, W, H);

    for (const c of connections) {
      drawAudioPatchCord(c.x1, c.y1, c.x2, c.y2, c.closeness, synth.timeData, timestamp);
    }

    // 更新並繪製流動訊號粒子
    const activeParticles = [];
    for (const p of pulseParticles) {
      p.t += 0.06;
      if (p.t < 1.0) {
        const px = p.x1 + (p.x2 - p.x1) * p.t;
        const py = p.y1 + (p.y2 - p.y1) * p.t;
        arCtx.beginPath();
        arCtx.arc(px, py, 5, 0, Math.PI * 2);
        arCtx.fillStyle = '#ffbe0b';
        arCtx.shadowColor = '#ffbe0b';
        arCtx.shadowBlur = 12;
        arCtx.fill();
        arCtx.shadowBlur = 0;
        activeParticles.push(p);
      }
    }
    pulseParticles = activeParticles;

    for (const n of nodes) {
      drawSynthNode(n, W, H, timestamp);
    }

    drawMasterScope();
    updateBottomStrip(nodes, connections, frameHistory.length);

    requestAnimationFrame(loop);
  }
})();

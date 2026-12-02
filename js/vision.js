/**
 * Tabletop Computer Vision & Hybrid Object Tracker
 * 結合：
 * 1. 背景差分校正 (Empty Desk Calibration)
 * 2. Sobel 邊緣密度與連通區域分析 (BFS Connected Components)
 * 3. 二階影像矩 (2nd-Order Image Moments) 計算物體旋轉角 θ 與長寬離心率 (辨識筆 vs 馬克杯 vs 色紙)
 * 4. 跨維度混合實體與虛擬物件 (Hybrid Physical + Virtual Props)
 */
class VisionEngine {
  constructor() {
    this.w = 160;
    this.h = 120;

    // 供 WebGL Shader 與 CV 讀取的合成來源畫布 (640x480)
    this.compositeCanvas = document.createElement('canvas');
    this.compositeCanvas.width = 640;
    this.compositeCanvas.height = 480;
    this.compCtx = this.compositeCanvas.getContext('2d');

    // 低解析度高速 CV 運算畫布 (160x120)
    this.cvCanvas = document.createElement('canvas');
    this.cvCanvas.width = this.w;
    this.cvCanvas.height = this.h;
    this.cvCtx = this.cvCanvas.getContext('2d', { willReadFrequently: true });

    this.gridW = 32;
    this.gridH = 24;
    this.cellW = this.w / this.gridW;
    this.cellH = this.h / this.gridH;

    this.bgLuma = null; // 桌面背景基準幀
    this.hasBgCalibration = false;

    this.edgeThreshold = 34;
    this.minCells = 3;
    this.smoothing = 0.72;
    this.mirrorCam = false;

    this.cvNodes = [];
    this.virtualProps = [];
    this.nextId = 1;
  }

  /**
   * 擷取當前空桌面作為背景基準，排除桌面木紋或固定雜訊
   */
  calibrateBackground(videoEl) {
    if (!videoEl || videoEl.readyState < 2) return false;
    this.cvCtx.save();
    if (this.mirrorCam) {
      this.cvCtx.translate(this.w, 0);
      this.cvCtx.scale(-1, 1);
    }
    this.cvCtx.drawImage(videoEl, 0, 0, this.w, this.h);
    this.cvCtx.restore();

    const data = this.cvCtx.getImageData(0, 0, this.w, this.h).data;
    this.bgLuma = new Float32Array(this.w * this.h);
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      this.bgLuma[p] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    }
    this.hasBgCalibration = true;
    return true;
  }

  clearCalibration() {
    this.bgLuma = null;
    this.hasBgCalibration = false;
  }

  /**
   * 新增可拖曳、可滾輪旋轉的虛擬桌面物件 (馬克杯、筆、色紙、水晶)
   */
  spawnVirtualProp(type, normX = 0.5, normY = 0.5) {
    const presets = {
      mug: {
        role: 'BASS',
        label: 'MUG (馬克杯)',
        radius: 0.075,
        elongation: 1.05,
        color: '#00f5d4',
        angle: 0,
      },
      pen: {
        role: 'ARP',
        label: 'PEN (文具筆)',
        radius: 0.068,
        elongation: 2.8,
        color: '#ffbe0b',
        angle: -0.45,
      },
      paper: {
        role: 'PAD',
        label: 'PAPER (色紙)',
        radius: 0.088,
        elongation: 1.35,
        color: '#ff007f',
        angle: 0.2,
      },
      crystal: {
        role: 'FM',
        label: 'PRISM (稜鏡)',
        radius: 0.055,
        elongation: 1.15,
        color: '#3a86ff',
        angle: 0.78,
      },
    };
    const cfg = presets[type] || presets.mug;
    const jitter = () => (Math.random() - 0.5) * 0.22;
    const prop = {
      id: this.nextId++,
      isVirtual: true,
      type,
      role: cfg.role,
      label: cfg.label,
      normX: Math.max(0.15, Math.min(0.85, normX + jitter())),
      normY: Math.max(0.18, Math.min(0.82, normY + jitter())),
      radius: cfg.radius,
      elongation: cfg.elongation,
      angle: cfg.angle,
      color: cfg.color,
      freq: 220,
      noteName: 'A3',
    };
    this.virtualProps.push(prop);
    return prop;
  }

  clearVirtualProps() {
    this.virtualProps = [];
  }

  /**
   * 繪製合成畫面 (視訊底圖 + 虛擬物件幾何圖形)，供 WebGL 邊緣偵測 Shader 渲染
   */
  updateComposite(videoEl, cameraActive) {
    const ctx = this.compCtx;
    const cw = this.compositeCanvas.width;
    const ch = this.compositeCanvas.height;

    if (cameraActive && videoEl && videoEl.readyState >= 2) {
      ctx.save();
      if (this.mirrorCam) {
        ctx.translate(cw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoEl, 0, 0, cw, ch);
      ctx.restore();
    } else {
      // 深色實體合成器工作檯紋理
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, cw, ch);
    }

    // 將虛擬桌面物件繪製到合成緩衝區，使 WebGL Sobel Shader 能同步產生真實邊緣發光
    for (const p of this.virtualProps) {
      const x = p.normX * cw;
      const y = p.normY * ch;
      const r = p.radius * Math.min(cw, ch);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#1e293b';
      ctx.lineWidth = 4;

      if (p.type === 'mug') {
        // 馬克杯：雙層圓環 + 把手
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(r * 0.8, -r * 0.22, r * 0.32, r * 0.44);
      } else if (p.type === 'pen') {
        // 筆：細長六角筆身 + 筆尖
        const len = r * 1.65;
        const thick = r * 0.24;
        ctx.beginPath();
        ctx.moveTo(-len, -thick);
        ctx.lineTo(len * 0.75, -thick);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.75, thick);
        ctx.lineTo(-len, thick);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.type === 'paper') {
        // 色紙：方形傾角紙張與內部摺線
        const s = r * 0.95;
        ctx.fillRect(-s, -s * 0.8, s * 2, s * 1.6);
        ctx.strokeRect(-s, -s * 0.8, s * 2, s * 1.6);
        ctx.beginPath();
        ctx.moveTo(-s, -s * 0.8);
        ctx.lineTo(s, s * 0.8);
        ctx.stroke();
      } else {
        // 稜鏡水晶：多邊形晶體
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * r * 0.85;
          const py = Math.sin(a) * r * 0.85;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * 執行攝影機實體桌面物件偵測與形態分類
   */
  processFrame(videoEl, cameraActive) {
    this.updateComposite(videoEl, cameraActive);

    if (!cameraActive || !videoEl || videoEl.readyState < 2) {
      return [...this.virtualProps];
    }

    // 擷取視訊至低解析度 CV 畫布
    this.cvCtx.save();
    if (this.mirrorCam) {
      this.cvCtx.translate(this.w, 0);
      this.cvCtx.scale(-1, 1);
    }
    this.cvCtx.drawImage(videoEl, 0, 0, this.w, this.h);
    this.cvCtx.restore();

    const data = this.cvCtx.getImageData(0, 0, this.w, this.h).data;
    const w = this.w;
    const h = this.h;

    const gridDensity = new Int16Array(this.gridW * this.gridH);
    const thresh = this.edgeThreshold;

    // 1. 計算每個網格的邊緣強度 + 背景差分
    for (let y = 1; y < h - 1; y++) {
      const gy = Math.floor(y / this.cellH);
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const idx = p * 4;
        const lum = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
        const lumR = data[idx + 4] * 0.299 + data[idx + 5] * 0.587 + data[idx + 6] * 0.114;
        const lumD = data[idx + w * 4] * 0.299 + data[idx + w * 4 + 1] * 0.587 + data[idx + w * 4 + 2] * 0.114;

        let score = Math.abs(lumR - lum) + Math.abs(lumD - lum);

        // 若已完成空桌面校正，疊加背景差分權重以凸顯新擺放的物品
        if (this.hasBgCalibration && this.bgLuma) {
          const bgDiff = Math.abs(lum - this.bgLuma[p]);
          score = score * 0.55 + bgDiff * 0.85;
        }

        if (score > thresh) {
          const gx = Math.floor(x / this.cellW);
          gridDensity[gy * this.gridW + gx]++;
        }
      }
    }

    // 2. BFS 連通元件分群 + 二階影像矩計算 (重心、面積、長寬比、主軸旋轉角 θ)
    const visited = new Uint8Array(this.gridW * this.gridH);
    const blobs = [];

    for (let gy = 1; gy < this.gridH - 1; gy++) {
      for (let gx = 1; gx < this.gridW - 1; gx++) {
        const gIdx = gy * this.gridW + gx;
        if (visited[gIdx] || gridDensity[gIdx] < 4) continue;

        const queue = [[gx, gy]];
        visited[gIdx] = 1;

        let m00 = 0, m10 = 0, m01 = 0, m20 = 0, m02 = 0, m11 = 0;
        let cellCount = 0;

        while (queue.length > 0) {
          const [cx, cy] = queue.pop();
          const weight = gridDensity[cy * this.gridW + cx];
          cellCount++;
          m00 += weight;
          m10 += cx * weight;
          m01 += cy * weight;
          m20 += cx * cx * weight;
          m02 += cy * cy * weight;
          m11 += cx * cy * weight;

          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
          for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx >= 1 && nx < this.gridW - 1 && ny >= 1 && ny < this.gridH - 1) {
              const nIdx = ny * this.gridW + nx;
              if (!visited[nIdx] && gridDensity[nIdx] >= 4) {
                visited[nIdx] = 1;
                queue.push([nx, ny]);
              }
            }
          }
        }

        // 過濾太小雜訊或全畫面邊框
        if (cellCount >= this.minCells && cellCount < this.gridW * this.gridH * 0.45) {
          const meanX = m10 / m00;
          const meanY = m01 / m00;
          const mu20 = m20 / m00 - meanX * meanX;
          const mu02 = m02 / m00 - meanY * meanY;
          const mu11 = m11 / m00 - meanX * meanY;

          // 物體主軸旋轉角 θ (-π/2 ~ π/2)
          const angle = 0.5 * Math.atan2(2 * mu11, mu20 - mu02);

          // 由慣性特徵值推算長短軸比 (Elongation)
          const common = Math.sqrt(Math.pow(mu20 - mu02, 2) + 4 * mu11 * mu11);
          const lambda1 = Math.max(0.1, mu20 + mu02 + common);
          const lambda2 = Math.max(0.1, mu20 + mu02 - common);
          const elongation = Math.sqrt(lambda1 / lambda2);

          const radius = Math.max(0.045, Math.min(0.16, Math.sqrt(cellCount) / this.gridW * 1.1));

          // 根據幾何特徵自動分類物品角色
          let role = 'PAD';
          let label = 'OBJECT (色紙/塊)';
          let color = '#ff007f';

          if (elongation > 1.85) {
            role = 'ARP';
            label = 'ELONGATED (筆/長物)';
            color = '#ffbe0b';
          } else if (cellCount <= 8) {
            role = 'FM';
            label = 'SMALL (小物/硬幣)';
            color = '#3a86ff';
          } else if (elongation < 1.35) {
            role = 'BASS';
            label = 'ROUND (馬克杯/圓物)';
            color = '#00f5d4';
          }

          blobs.push({
            normX: meanX / this.gridW,
            normY: meanY / this.gridH,
            radius,
            angle,
            elongation,
            role,
            label,
            color,
          });
        }
      }
    }

    // 3. 最近鄰追蹤與指數平滑 (EMA Tracking)
    const nextTracked = [];
    const used = new Set();
    const alpha = this.smoothing;

    for (const prev of this.cvNodes) {
      let bestDist = 0.22;
      let bestIdx = -1;
      for (let i = 0; i < blobs.length; i++) {
        if (used.has(i)) continue;
        const d = Math.hypot(blobs[i].normX - prev.normX, blobs[i].normY - prev.normY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        used.add(bestIdx);
        const b = blobs[bestIdx];
        prev.normX = prev.normX * alpha + b.normX * (1 - alpha);
        prev.normY = prev.normY * alpha + b.normY * (1 - alpha);
        prev.radius = prev.radius * alpha + b.radius * (1 - alpha);
        prev.angle = prev.angle * alpha + b.angle * (1 - alpha);
        prev.elongation = b.elongation;
        prev.role = b.role;
        prev.label = b.label;
        prev.color = b.color;
        prev.misses = 0;
        nextTracked.push(prev);
      } else {
        prev.misses = (prev.misses || 0) + 1;
        if (prev.misses < 8) {
          nextTracked.push(prev);
        }
      }
    }

    for (let i = 0; i < blobs.length; i++) {
      if (!used.has(i) && nextTracked.length < 6) {
        const b = blobs[i];
        nextTracked.push({
          id: this.nextId++,
          isVirtual: false,
          ...b,
          misses: 0,
          freq: 220,
          noteName: 'A3',
        });
      }
    }

    this.cvNodes = nextTracked;
    return [...this.cvNodes, ...this.virtualProps];
  }
}

window.VisionEngine = VisionEngine;

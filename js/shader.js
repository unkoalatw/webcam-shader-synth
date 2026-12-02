/**
 * WebGL2 GPU Edge-Detection & Cyberpunk Shader Pipeline
 * 實時將視訊或虛擬桌面紋理轉換為高對比邊緣偵測、方向相位與聲學共振視覺
 */
class ShaderRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false });
    this.mode = 0; // 0: Neon Edge, 1: Spectral Angle, 2: High-Contrast Mono, 3: AR Desk Mix
    this.threshold = 0.18;
    this.mirror = false;

    if (!this.gl) {
      console.warn('WebGL2 unavailable, falling back to 2D canvas');
      return;
    }
    this.initGL();
  }

  initGL() {
    const gl = this.gl;

    const vsSource = `#version 300 es
      in vec2 a_pos;
      out vec2 v_uv;
      uniform bool u_mirror;
      void main() {
        vec2 uv = a_pos * 0.5 + 0.5;
        uv.y = 1.0 - uv.y;
        if (u_mirror) uv.x = 1.0 - uv.x;
        v_uv = uv;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSource = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;

      uniform sampler2D u_tex;
      uniform vec2 u_res;
      uniform float u_time;
      uniform float u_thresh;
      uniform float u_bass;
      uniform float u_high;
      uniform int u_mode;

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      vec3 hsv2rgb(vec3 c) {
        vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
        vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
        return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
      }

      void main() {
        vec2 px = 1.5 / u_res;

        // 3x3 Sobel Kernel
        float tl = luma(texture(u_tex, v_uv + vec2(-px.x, -px.y)).rgb);
        float tm = luma(texture(u_tex, v_uv + vec2( 0.0,  -px.y)).rgb);
        float tr = luma(texture(u_tex, v_uv + vec2( px.x, -px.y)).rgb);
        float ml = luma(texture(u_tex, v_uv + vec2(-px.x,  0.0)).rgb);
        float mr = luma(texture(u_tex, v_uv + vec2( px.x,  0.0)).rgb);
        float bl = luma(texture(u_tex, v_uv + vec2(-px.x,  px.y)).rgb);
        float bm = luma(texture(u_tex, v_uv + vec2( 0.0,   px.y)).rgb);
        float br = luma(texture(u_tex, v_uv + vec2( px.x,  px.y)).rgb);

        float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
        float gy = -tl - 2.0 * tm - tr + bl + 2.0 * bm + br;

        float mag = length(vec2(gx, gy));
        float edge = smoothstep(u_thresh * 0.6, u_thresh * 1.8, mag);

        vec3 rawCol = texture(u_tex, v_uv).rgb;

        // 細緻背景桌面座標格線
        vec2 gridUV = v_uv * vec2(32.0, 20.0);
        vec2 gridLine = abs(fract(gridUV - 0.5) - 0.5) / fwidth(gridUV);
        float grid = 1.0 - min(min(gridLine.x, gridLine.y), 1.0);
        vec3 baseBg = vec3(0.018, 0.028, 0.048) + grid * vec3(0.0, 0.045, 0.055) * (0.5 + 0.5 * u_bass);

        vec3 col = baseBg;

        if (u_mode == 0) {
          // Mode 0: Neon Matrix Edge (高對比青綠發光邊緣)
          vec3 neon = mix(vec3(0.0, 0.96, 0.83), vec3(0.22, 0.52, 1.0), sin(v_uv.y * 6.0 + u_time) * 0.5 + 0.5);
          col = baseBg + rawCol * 0.07 + neon * edge * (1.2 + u_bass * 0.8);
        } else if (u_mode == 1) {
          // Mode 1: Spectral Orientation (根據物品輪廓切線角度渲染光譜色)
          float angle = atan(gy, gx) / 6.2831853 + 0.5;
          vec3 spec = hsv2rgb(vec3(fract(angle + u_time * 0.05), 0.85, 1.0));
          col = baseBg + spec * edge * (1.3 + u_high);
        } else if (u_mode == 2) {
          // Mode 2: Pure Binary Stencil (極致黑白版畫合成器風格)
          float bw = step(u_thresh, mag);
          col = vec3(bw * 0.92) + vec3(0.0, 0.12, 0.1) * (1.0 - bw) * grid;
        } else {
          // Mode 3: Augmented Desk (保留真實桌面暗調色彩 + 發光輪廓)
          col = rawCol * 0.48 + vec3(0.0, 0.96, 0.83) * edge * 0.95;
        }

        // CRT 掃描線與邊角暗角 (Vignette)
        float scan = 0.94 + 0.06 * sin(v_uv.y * u_res.y * 1.4);
        vec2 d = v_uv - 0.5;
        float vig = 1.0 - dot(d, d) * 0.55;

        outColor = vec4(col * scan * vig, 1.0);
      }
    `;

    const vs = this.compile(gl.VERTEX_SHADER, vsSource);
    const fs = this.compile(gl.FRAGMENT_SHADER, fsSource);
    this.prog = gl.createProgram();
    gl.attachShader(this.prog, vs);
    gl.attachShader(this.prog, fs);
    gl.linkProgram(this.prog);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const loc = gl.getAttribLocation(this.prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.uniforms = {
      res: gl.getUniformLocation(this.prog, 'u_res'),
      time: gl.getUniformLocation(this.prog, 'u_time'),
      thresh: gl.getUniformLocation(this.prog, 'u_thresh'),
      bass: gl.getUniformLocation(this.prog, 'u_bass'),
      high: gl.getUniformLocation(this.prog, 'u_high'),
      mode: gl.getUniformLocation(this.prog, 'u_mode'),
      mirror: gl.getUniformLocation(this.prog, 'u_mirror'),
    };
  }

  compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
    }
  }

  render(sourceCanvasOrVideo, timeSec, bassLevel, highLevel) {
    const gl = this.gl;
    if (!gl || !sourceCanvasOrVideo) return;

    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvasOrVideo);
    } catch (e) {
      return;
    }

    gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.time, timeSec);
    gl.uniform1f(this.uniforms.thresh, this.threshold);
    gl.uniform1f(this.uniforms.bass, bassLevel);
    gl.uniform1f(this.uniforms.high, highLevel);
    gl.uniform1i(this.uniforms.mode, this.mode);
    gl.uniform1i(this.uniforms.mirror, this.mirror ? 1 : 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

window.ShaderRenderer = ShaderRenderer;

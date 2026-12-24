/* The wallpaper behind the glass: a wall of dots that plays the animations, one WebGL picture that fills the window.
 * It stands still while the page is scrolled, so the cards of glass move over it.
 *
 * SPDX-License-Identifier: MIT, (c) 2026 Acriz Lu
 */
(() => {
  "use strict";
  const VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position = vec4(at, 0., 1.); }`;

  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uTime, uPitch, uMix;
uniform sampler2D uA, uB; uniform vec4 uPicA, uPicB; uniform vec3 uTintA, uTintB;
out vec4 color;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The two pictures; the new one comes in as a wave from the lower left, dot by dot.
vec3 picture(vec2 p){
  vec3 a = texture(uA, clamp((p - uPicA.xy) / uPicA.zw, 0., 1.)).rgb;
  if (uMix <= 0.) return a;
  vec2 u = p / uSize;
  float k = smoothstep(0., .28, uMix * 1.5 - (u.x * .45 + (1. - u.y) * .55) - .16 * hash(floor(p / uPitch)));
  return mix(a, texture(uB, clamp((p - uPicB.xy) / uPicB.zw, 0., 1.)).rgb, k);
}
// Two colours that drift slowly, so that dark pictures have light as well.
vec3 drift(vec2 p){
  vec2 q = p / uSize.y; float t = uTime * .07;
  float a = .5 + .5 * sin(q.x * 2.3 + sin(q.y * 1.9 + t * 3.) + t * 4.);
  float b = .5 + .5 * sin(q.y * 2.7 - q.x * 1.5 + 1.4 * sin(q.x * 2.1 - t * 2.) - t * 3.);
  return mix(uTintA, uTintB, b) * pow(a * b, 1.3);
}
vec3 light(vec2 p){
  vec3 c = picture(p); float l = dot(c, vec3(.3, .59, .11));
  c = max(mix(vec3(l), c, 1.35), 0.);                    // richer colours
  c *= mix(.86, .50, smoothstep(.45, 1., l));            // bright pictures must not outshine the text
  return c + drift(p) * .34 * (1. - .7 * l);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 g = p / uPitch, id = floor(g), l = g - id - .5, c = (id + .5) * uPitch;
  float h = uPitch * .24;
  vec3 lit = .25 * (light(c + vec2(-h, -h)) + light(c + vec2(h, -h)) + light(c + vec2(-h, h)) + light(c + h));
  float lum = dot(lit, vec3(.3, .59, .11)), aa = .8 / uPitch;
  float r = mix(.12, .47, pow(clamp(lum * 1.25, 0., 1.), .55));
  float shimmer = .5 + .5 * sin(id.x * .11 + id.y * .17 - uTime * 1.3);
  vec2 split = (.03 + .045 * shimmer) * vec2(.8, .6);    // red, green and blue a little apart, as on a real panel
  vec3 d = vec3(length(l - split), length(l), length(l + split));
  vec3 m = 1. - smoothstep(vec3(r - aa), vec3(r + aa), d);
  vec3 o = vec3(.012, .014, .030) + m * (vec3(.040, .046, .088) + lit * 1.18) + lit * .16;
  color = vec4(o + (hash(gl_FragCoord.xy + fract(uTime)) - .5) * .008, 1.);
}`;

  function compile(gl, kind, source) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  class Wall {
    /* first: what is shown at the start, { video, poster, focus: [across, down], colours: [hex, hex] }. */
    constructor(canvas, first, { onslow = null } = {}) {
      const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("no WebGL 2");
      Object.assign(this, { canvas, gl, onslow });
      this.fixed = Number(new URLSearchParams(location.search).get("q")) || 0;       // ?q=1 keeps the full resolution
      this.quality = this.fixed || 1;
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "link");
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, "at");
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      this.place = new Proxy({}, { get: (known, name) => known[name] ??= gl.getUniformLocation(program, name) });
      for (const unit of [0, 1]) {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 26]));
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      }
      gl.uniform1i(this.place.uA, 0); gl.uniform1i(this.place.uB, 1);
      this.now = this.next = first; this.after = null; this.mix = 0; this.moving = true;
      this.colours = first.colours.map(rgb); this.loaded = []; this.clock = 8; this.last = 0; this.slow = 16; this.late = 0;
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.dead = true; document.documentElement.classList.add("no-gl"); });
      this.draw = this.draw.bind(this);
      requestAnimationFrame(this.draw);
    }

    /* Another picture. While one is still coming in, the newest wish waits. */
    show(source) {
      if (source === (this.after || this.next)) return;
      if (this.mix > 0) { this.after = source; return; }
      this.after = null; this.next = source; this.mix = .0001; this.loaded[1] = null;
      source.start?.();
    }

    /* The newest frame of an animation into a texture; its still picture until the animation runs. */
    feed(unit, source) {
      const gl = this.gl, v = source.video, ready = v && v.readyState >= 2 && v.videoWidth, from = ready ? v : source.poster;
      if (!ready && !(from && from.complete && from.naturalWidth)) return false;
      const key = from.src + (ready ? v.currentTime.toFixed(3) : "");
      if (this.loaded[unit] !== key) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, from); this.loaded[unit] = key; } catch { return false; }
      }
      source.size = ready ? [v.videoWidth, v.videoHeight] : [from.naturalWidth, from.naturalHeight];
      return true;
    }

    /* Where the picture lies so that it covers the window: x, y, width, height in device pixels. */
    cover({ size = [3, 4], focus = [.5, .2] }, W, H) {
      const s = Math.max(W / size[0], H / size[1]), w = size[0] * s, h = size[1] * s;
      return [(W - w) * focus[0], (H - h) * focus[1], w, h];
    }

    draw(time) {
      requestAnimationFrame(this.draw);
      if (this.dead || document.hidden || time - this.last < 13) return;             // 60 to 75 a second are enough
      const dt = Math.min(.05, (time - this.last) / 1000); this.last = time;
      const { gl, place, canvas } = this, ratio = Math.min(devicePixelRatio || 1, 2) * this.quality;
      const w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }

      // when the computer cannot keep up for two seconds: first glass that does not bend, then fewer pixels
      if (!this.fixed) {
        this.slow += (dt * 1000 - this.slow) * .05; this.late = this.slow > 27 ? this.late + dt : 0;
        if (this.late > 2) { if (!this.onslow?.()) this.quality = Math.max(.5, this.quality * .8); this.slow = 16; this.late = 0; }
      }
      if (this.moving) this.clock += dt;
      this.feed(0, this.now);
      if (this.mix > 0) {
        if (this.feed(1, this.next)) this.mix += dt / 1.1;
        if (this.mix >= 1) {
          this.now.stop?.(this.next); this.now = this.next; this.mix = 0; this.loaded[0] = null; this.feed(0, this.now);
          if (this.after) { const wish = this.after; this.after = null; this.show(wish); }
        }
      }
      const pull = Math.min(1, dt * 2.4);
      this.colours = this.colours.map((c, i) => { const to = rgb((this.after || this.next).colours[i]); return c.map((v, k) => v + (to[k] - v) * pull); });
      gl.uniform2f(place.uSize, w, h); gl.uniform1f(place.uTime, this.clock); gl.uniform1f(place.uMix, this.mix);
      gl.uniform1f(place.uPitch, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pitch")) || 9) * ratio);
      gl.uniform4f(place.uPicA, ...this.cover(this.now, w, h)); gl.uniform4f(place.uPicB, ...this.cover(this.next, w, h));
      gl.uniform3f(place.uTintA, ...this.colours[0]); gl.uniform3f(place.uTintB, ...this.colours[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  window.Wall = Wall;
})();

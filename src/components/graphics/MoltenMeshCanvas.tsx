'use client';

import React, { useEffect, useRef } from 'react';

interface MoltenMeshCanvasProps {
  className?: string;
  variant?: 'hero' | 'auth' | 'cta';
  speed?: number;
}

const VERT_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform vec3 u_c4;
uniform vec3 u_c5;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * min(aspect, 1.85), uv.y - 0.5);
  p += (u_mouse - 0.5) * 0.07;

  float t = u_time;
  float n1 = snoise(vec3(p * 1.15 + vec2(t * 0.15, -t * 0.09), t * 0.20));
  float n2 = snoise(vec3(p * 1.7 + vec2(-t * 0.13, t * 0.16) + n1 * 0.45, t * 0.26 + 3.1));
  float n3 = snoise(vec3(p * 0.95 + vec2(t * 0.10, t * 0.13) - n2 * 0.35, t * 0.18 + 7.4));

  float waveA = sin((uv.x * 3.2 - uv.y * 2.0) + n1 * 2.1 + t * 0.5) * 0.5 + 0.5;
  float waveB = cos((uv.x * 2.4 + uv.y * 2.8) + n2 * 2.3 - t * 0.45) * 0.5 + 0.5;
  float waveC = smoothstep(-0.35, 0.72, n3 + 0.25 * sin(uv.x * 3.8 + t * 0.55));

  vec3 col = mix(u_c1, u_c2, smoothstep(0.08, 0.92, waveA));
  col = mix(col, u_c3, smoothstep(0.22, 0.88, waveB) * 0.75);
  col = mix(col, u_c4, smoothstep(0.30, 0.92, waveC) * 0.65);

  float crest = pow(max(0.0, 1.0 - abs(n1 + n2 * 0.55)), 2.8);
  col = mix(col, u_c5, crest * 0.38);
  gl_FragColor = vec4(col, 1.0);
}
`;

type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const v = parseInt(h.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

// Foundary OS Molten Crimson & Deep Forge Slate WebGL palettes
const PALETTES: Record<'hero' | 'auth' | 'cta', [RGB, RGB, RGB, RGB, RGB]> = {
  hero: [hex('#7F1D1D'), hex('#DC2626'), hex('#EF233C'), hex('#1E293B'), hex('#FF8A8A')],
  auth: [hex('#991B1B'), hex('#DC2626'), hex('#EF233C'), hex('#450A0A'), hex('#FCA5A5')],
  cta:  [hex('#881337'), hex('#DC2626'), hex('#EF233C'), hex('#0F172A'), hex('#FF6B6B')],
};

export function MoltenMeshCanvas({
  className = '',
  variant = 'hero',
  speed = 1,
}: MoltenMeshCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let isVisible = true;
    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;

    const onMove = (e: PointerEvent) => {
      if (!window.innerWidth || !window.innerHeight) return;
      targetMouseX = e.clientX / window.innerWidth;
      targetMouseY = 1 - e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            isVisible = entries[0]?.isIntersecting ?? true;
          }, { threshold: 0.01 })
        : null;
    observer?.observe(canvas);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(180, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
    if (gl) {
      const compile = (type: number, src: string) => {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = vs && fs ? gl.createProgram() : null;
      if (vs && fs && prog) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, 'a_position');
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

          const uTime = gl.getUniformLocation(prog, 'u_time');
          const uRes = gl.getUniformLocation(prog, 'u_resolution');
          const uMouse = gl.getUniformLocation(prog, 'u_mouse');
          const pal = PALETTES[variant];
          gl.uniform3fv(gl.getUniformLocation(prog, 'u_c1'), pal[0]);
          gl.uniform3fv(gl.getUniformLocation(prog, 'u_c2'), pal[1]);
          gl.uniform3fv(gl.getUniformLocation(prog, 'u_c3'), pal[2]);
          gl.uniform3fv(gl.getUniformLocation(prog, 'u_c4'), pal[3]);
          gl.uniform3fv(gl.getUniformLocation(prog, 'u_c5'), pal[4]);

          const start = performance.now();
          const frame = (now: number) => {
            if (isVisible) {
              mouseX += (targetMouseX - mouseX) * 0.05;
              mouseY += (targetMouseY - mouseY) * 0.05;
              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.uniform1f(uTime, reducedMotion ? 1.5 : ((now - start) / 1000) * speed);
              gl.uniform2f(uRes, canvas.width, canvas.height);
              gl.uniform2f(uMouse, mouseX, mouseY);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }
            if (!reducedMotion) rafId = requestAnimationFrame(frame);
          };
          rafId = requestAnimationFrame(frame);

          return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('resize', resize);
            observer?.disconnect();
          };
        }
      }
    }

    // 2D fallback gradient
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      g.addColorStop(0, '#7F1D1D');
      g.addColorStop(0.5, '#DC2626');
      g.addColorStop(1, '#1E293B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, [variant, speed]);

  return <canvas ref={canvasRef} className={`w-full h-full block ${className}`} aria-hidden="true" />;
}

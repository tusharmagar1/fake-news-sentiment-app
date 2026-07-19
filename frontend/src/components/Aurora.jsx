/**
 * Aurora.jsx
 * Full-viewport WebGL aurora effect using OGL (pure JS, no native compile).
 * Renders three layered bands of light whose shape is driven by 2-D simplex
 * noise, giving the organic curtain-like motion of a real aurora borealis.
 *
 * Props
 *   colorStops  string[]   Three hex colors blended left→right across the aurora
 *   amplitude   number     Overall brightness / height of the bands (default 0.8)
 *   speed       number     Animation speed multiplier (default 0.35)
 *   className   string
 *
 * Accessibility: respects prefers-reduced-motion — animation loop still
 * runs (so the renderer cleans up correctly) but uTime is frozen, giving
 * a static snapshot of the aurora rather than blank canvas.
 */
import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { useEffect, useRef } from 'react';
import './Aurora.css';

/* ─── Shaders ──────────────────────────────────────────────────────────── */

const VERT = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

/*
 * Fragment shader – aurora curtain effect
 *
 * The aurora is built from three "bands" stacked vertically.  Each band is a
 * Gaussian falloff centred on a height that drifts with simplex-noise-based
 * turbulence.  A horizontal color gradient (uColorStop1→2→3) is modulated
 * across the band, with a brighter inner core for the neon-tube look.
 */
const FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAmplitude;
  uniform float uSpeed;
  uniform vec3  uColorStop1;
  uniform vec3  uColorStop2;
  uniform vec3  uColorStop3;

  varying vec2 vUv;

  /* ── Simplex 2-D noise (Ashima Arts / Ian McEwan, MIT) ── */
  vec3 _permute(vec3 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(
       0.211324865405187,   /*  (3 - sqrt(3)) / 6        */
       0.366025403784439,   /*  (sqrt(3) - 1) / 2        */
      -0.577350269189626,   /*  -1 + 2 * C.x             */
       0.024390243902439);  /*  1 / 41                   */

    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);

    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;

    i = mod(i, 289.0);
    vec3 p = _permute(
      _permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));

    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
                             dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;

    vec3 x2   = 2.0 * fract(p * C.www) - 1.0;
    vec3 h    = abs(x2) - 0.5;
    vec3 ox   = floor(x2 + 0.5);
    vec3 a0   = x2 - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

    vec3 g;
    g.x  = a0.x  * x0.x   + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  /* Two octaves of fbm for smoother curtain distortion */
  float fbm2(vec2 p) {
    float v = 0.5 * snoise(p);
    v      += 0.25 * snoise(p * 2.0 + vec2(17.3, 31.7));
    return v;
  }

  /* One gaussian aurora band displaced by fbm turbulence */
  float band(vec2 uv, float t, float yCenter, float xFreq,
             float speed, float width) {
    float displacement = fbm2(vec2(uv.x * xFreq + t * speed,
                                   t * speed * 0.4)) * 0.22;
    float d = uv.y - yCenter - displacement;
    return exp(-(d * d) / (width * width));
  }

  void main() {
    vec2  uv = vUv;
    float t  = uTime * uSpeed;

    /* Three layered curtains at different heights / frequencies */
    float b1 = band(uv, t,        0.28, 1.6, 0.90, 0.058) * 1.00;
    float b2 = band(uv, t + 1.7,  0.40, 2.2, 0.65, 0.038) * 0.72;
    float b3 = band(uv, t + 4.1,  0.20, 3.0, 1.10, 0.030) * 0.48;

    float aurora = clamp((b1 + b2 + b3) * uAmplitude, 0.0, 1.0);

    /* Horizontal colour blend (slowly animated) */
    float cx = uv.x + snoise(vec2(uv.x * 1.1, t * 0.06 + uv.y)) * 0.09;
    cx = clamp(cx, 0.0, 1.0);

    vec3 col = (cx < 0.5)
      ? mix(uColorStop1, uColorStop2, cx * 2.0)
      : mix(uColorStop2, uColorStop3, (cx - 0.5) * 2.0);

    /* Inner glow — brighter core on the primary band */
    float inner = band(uv, t, 0.28, 1.6, 0.90, 0.020) * uAmplitude;
    col += uColorStop2 * inner * 0.35;

    /* Feather top / bottom so it blends into a dark background */
    float edgeFade = smoothstep(0.0, 0.07, uv.y)
                   * smoothstep(1.0, 0.45, uv.y);

    float alpha = aurora * 0.78 * edgeFade;

    gl_FragColor = vec4(col, alpha);
  }
`;

/* ─── Helpers ───────────────────────────────────────────────────────────── */

/** Parse a 6-digit hex color string to a normalised [r, g, b] array. */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export default function Aurora({
  colorStops = ['#00d2ff', '#7c3aed', '#ff6b6b'],
  amplitude = 1.0,
  speed = 0.5,
  className = '',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    /* Freeze animation for users who prefer reduced motion. The renderer
       still runs so cleanup works correctly — we just stop advancing time. */
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    /* ── OGL setup ── */
    const renderer = new Renderer({ alpha: true, antialias: false });
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    container.appendChild(gl.canvas);

    const geometry = new Triangle(gl);

    const [c1, c2, c3] = colorStops.map(hexToRgb);

    const program = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      uniforms: {
        uTime:       { value: 0 },
        uAmplitude:  { value: amplitude },
        uSpeed:      { value: speed },
        uColorStop1: { value: c1 },
        uColorStop2: { value: c2 },
        uColorStop3: { value: c3 },
      },
      transparent: true,
      depthTest: false,
    });

    const mesh = new Mesh(gl, { geometry, program });

    /* ── Resize handling ── */
    function resize() {
      renderer.setSize(container.offsetWidth, container.offsetHeight);
    }
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    /* ── Animation loop ── */
    let animId;
    function render(timestamp) {
      animId = requestAnimationFrame(render);
      if (!prefersReduced) {
        program.uniforms.uTime.value = timestamp * 0.001;
      }
      renderer.render({ scene: mesh });
    }
    animId = requestAnimationFrame(render);

    /* ── Cleanup ── */
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(colorStops), amplitude, speed]);

  return (
    <div
      ref={containerRef}
      className={`aurora-container${className ? ' ' + className : ''}`}
    />
  );
}

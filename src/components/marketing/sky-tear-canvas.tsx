"use client";

import * as React from "react";

const SKY_TEXTURE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=2400&q=88";
const SKY_FALLBACK = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=640&q=70";
const PAINTING_TEXTURE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093759_e422d95f-ccf0-42a4-ad64-da55c989689a.png&w=2400&q=88";
const HAND_TEXTURE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094238_0cb8b41c-6868-49d6-b48c-0012d95b2932.png&w=900&q=90";
const NIGHT_TEXTURE = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094037_b5fcf34f-3245-4e3e-9e1d-9d2a2d441bf9.png&w=2400&q=88";

type Variant = "hero" | "night";
interface SkyTearCanvasProps {
  variant: Variant;
  className?: string;
}

interface Tear {
  x: number;
  y: number;
  createdAt: number;
  radius: number;
  life: number;
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform vec2 uResolution;
uniform float uAspect;
uniform float uTime;
uniform float uOpen;
uniform float uMode;
uniform float uPointerActive;
uniform vec2 uPointer;
uniform sampler2D uSky;
uniform sampler2D uUnder;
uniform sampler2D uHand;
uniform float uSkyAspect;
uniform float uUnderAspect;
uniform vec4 uTears[18];
uniform float uTearLife[18];

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += valueNoise(p) * amplitude;
    p = p * 2.03 + vec2(17.1, 9.2);
    amplitude *= 0.5;
  }
  return value;
}

float smoothMax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}

vec2 coverUv(vec2 uv, float textureAspect, float screenAspect, float zoom, vec2 shift) {
  vec2 p = uv - 0.5;
  if (screenAspect > textureAspect) {
    p.y *= screenAspect / textureAspect;
  } else {
    p.x *= textureAspect / screenAspect;
  }
  return p / zoom + 0.5 + shift;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  vec2 parallax = vec2(uPointer.x / max(uAspect, 0.1), uPointer.y) * 0.006;
  float slowDrift = sin(uTime * 0.008) * 0.012;
  vec2 skyUv = coverUv(uv, uSkyAspect, uAspect, 1.06,
    vec2(slowDrift, 0.0) - parallax);
  vec2 underUv = coverUv(uv, uUnderAspect, uAspect, 1.10,
    vec2(-slowDrift * 0.55, 0.016) + parallax * 0.65);
  vec3 sky = texture2D(uSky, skyUv).rgb;
  vec3 underImage = texture2D(uUnder, underUv).rgb;

  float field;
  if (uMode < 0.5) {
    float baseNoise = (fbm(p * 3.2 + vec2(uTime * 0.012, 0.0)) - 0.5) * 0.16 * uOpen;
    field = 0.235 * uOpen - length(vec2(p.x / 0.86, p.y + 0.03)) + baseNoise;
  } else {
    float splitX = uAspect * 0.5 - uOpen * uAspect * 0.40;
    field = p.x - splitX + (fbm(p * 3.0 + vec2(0.0, uTime * 0.006)) - 0.5) * 0.34;
  }

  for (int i = 0; i < 18; i++) {
    vec4 tear = uTears[i];
    float age = uTime - tear.z;
    float life = max(uTearLife[i], 0.01);
    float progress = age / life;
    float grow = smoothstep(0.0, 0.07, progress);
    float heal = 1.0 - smoothstep(0.72, 1.0, progress);
    float tearRadius = tear.w * grow * heal;
    float tearField = tearRadius - distance(p, tear.xy);
    field = smoothMax(field, tearField, 0.045);
  }

  if (uPointerActive > 0.5) {
    float cursorField = 0.075 - distance(p, uPointer);
    field = smoothMax(field, cursorField, 0.035);
  }

  float raggedNoise =
    (valueNoise(p * 13.0 + vec2(uTime * 0.01, 0.0)) - 0.5) * 0.10 +
    (valueNoise(p * 42.0) - 0.5) * 0.044 +
    (valueNoise(p * 120.0) - 0.5) * 0.012;
  field += raggedNoise;

  vec3 color;
  if (uMode < 0.5) {
    float paintLight = mix(0.58, 1.0, smoothstep(0.0, 0.075, field));
    vec3 painting = underImage * paintLight;
    float outsideLip = (1.0 - smoothstep(-0.055, 0.005, field)) *
      smoothstep(-0.095, -0.025, field);
    sky *= 1.0 - outsideLip * 0.13;
    color = mix(sky, painting, smoothstep(-0.002, 0.002, field));
  } else {
    color = mix(sky, underImage, smoothstep(-0.002, 0.002, field));
  }

  float fibre = valueNoise(p * 260.0 + uTime * 0.02);
  float paperWidth = mix(0.007, 0.023, valueNoise(p * 22.0));
  float paperEdge = 1.0 - smoothstep(paperWidth, paperWidth + 0.006, abs(field));
  float rimShade = smoothstep(-paperWidth, paperWidth, field);
  vec3 paper = mix(vec3(0.985, 0.980, 0.958), vec3(0.73, 0.70, 0.64), rimShade * 0.46);
  paper += (fibre - 0.5) * 0.025;
  color = mix(color, paper, paperEdge);

  if (uMode < 0.5) {
    vec2 handCenter = vec2(0.045, -0.165);
    vec2 handUv = (p - handCenter) / 0.5 + 0.5;
    float handInside = step(0.0, field);
    float handDrop = smoothstep(0.43, 0.58, uOpen);
    if (handUv.x >= 0.0 && handUv.x <= 1.0 && handUv.y >= 0.0 && handUv.y <= 1.0) {
      vec4 hand = texture2D(uHand, handUv);
      float handShadow = texture2D(uHand, handUv + vec2(-0.035, -0.025)).a * 0.30 * handDrop;
      color *= 1.0 - handShadow;
      float handShade = mix(1.0, 0.62, handInside);
      color = mix(color, hand.rgb * handShade, hand.a * handDrop);
    }
  }

  float grain = hash21(gl_FragCoord.xy + vec2(uTime * 73.0, uTime * 31.0)) - 0.5;
  color += grain * 0.018;
  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function loadTexture(gl: WebGLRenderingContext, url: string) {
  return new Promise<{ texture: WebGLTexture; aspect: number }>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      const texture = gl.createTexture();
      if (!texture) {
        reject(new Error("Unable to create texture"));
        return;
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      resolve({ texture, aspect: image.naturalWidth / image.naturalHeight });
    };
    image.onerror = () => reject(new Error("Unable to load visual texture"));
    image.src = url;
  });
}

export function SkyTearCanvas({ variant, className = "" }: SkyTearCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvasRefValue = canvasRef.current;
    if (!canvasRefValue) return;
    const canvas = canvasRefValue;
    const glCandidate = canvas.getContext("webgl", {
      alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false,
    });
    if (!glCandidate) return;
    const context: WebGLRenderingContext = glCandidate;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let program: WebGLProgram | null = null;
    let frame = 0;
    let visible = true;
    let ready = false;
    let openedAt = 0;
    let pointerActive = false;
    let previousPointer: { x: number; y: number } | null = null;
    let pointer = { x: 0, y: 0 };
    const tears: Tear[] = [];
    const mode = variant === "hero" ? 0 : 1;
    const textureHandles: WebGLTexture[] = [];

    const addTear = (x: number, y: number, radius: number, life: number, at: number) => {
      tears.push({ x, y, radius, life, createdAt: at });
      while (tears.length > 18) tears.shift();
    };

    const getPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const aspect = rect.width / Math.max(rect.height, 1);
      return {
        x: ((event.clientX - rect.left) / rect.width - 0.5) * aspect,
        y: 0.5 - (event.clientY - rect.top) / rect.height,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reducedMotion) return;
      const point = getPoint(event);
      pointer = point;
      pointerActive = true;
      if (previousPointer) {
        const distance = Math.hypot(point.x - previousPointer.x, point.y - previousPointer.y);
        if (distance > 0.055) {
          addTear(point.x, point.y, 0.09 + Math.random() * 0.025, variant === "hero" ? 2.8 : 3.6, (performance.now() - openedAt) / 1000);
          previousPointer = point;
        }
      } else {
        previousPointer = point;
      }
      wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (reducedMotion) return;
      const point = getPoint(event);
      pointer = point;
      pointerActive = true;
      addTear(point.x, point.y, 0.17, 4.2, (performance.now() - openedAt) / 1000);
      wake();
    };
    const onPointerLeave = () => {
      pointerActive = false;
      previousPointer = null;
      wake();
    };

    const vertexSource = VERTEX_SHADER;
    let uniformLocations: Record<string, WebGLUniformLocation | null> = {};

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        context.viewport(0, 0, width, height);
      }
    }

    function draw(now: number) {
      if (!program || !ready || !visible) return;
      resize();
      const elapsed = (now - openedAt) / 1000;
      let opening = reducedMotion ? 1 : Math.max(0, Math.min(1, (now - openedAt - 350) / 1500));
      opening = 1.0 - Math.pow(1.0 - opening, 4.0);
      if (!reducedMotion) opening += Math.sin(opening * Math.PI) * 0.025;
      const duration = variant === "hero" ? 2.8 : 3.6;
      for (let i = tears.length - 1; i >= 0; i--) {
        if (elapsed - tears[i].createdAt > tears[i].life) tears.splice(i, 1);
      }

      context.useProgram(program);
      context.uniform2f(uniformLocations.uResolution, canvas.width, canvas.height);
      context.uniform1f(uniformLocations.uAspect, canvas.width / Math.max(canvas.height, 1));
      context.uniform1f(uniformLocations.uTime, elapsed);
      context.uniform1f(uniformLocations.uOpen, opening);
      context.uniform1f(uniformLocations.uMode, mode);
      context.uniform1f(uniformLocations.uPointerActive, pointerActive && !reducedMotion ? 1 : 0);
      context.uniform2f(uniformLocations.uPointer, pointer.x, pointer.y);

      const tearData = new Float32Array(18 * 4);
      const lifeData = new Float32Array(18);
      tears.forEach((tear, index) => {
        const offset = index * 4;
        tearData[offset] = tear.x;
        tearData[offset + 1] = tear.y;
        tearData[offset + 2] = tear.createdAt;
        tearData[offset + 3] = tear.radius;
        lifeData[index] = tear.life || duration;
      });
      context.uniform4fv(uniformLocations["uTears[0]"], tearData);
      context.uniform1fv(uniformLocations["uTearLife[0]"], lifeData);

      context.drawArrays(context.TRIANGLE_STRIP, 0, 4);

      if (!reducedMotion || pointerActive || tears.length > 0 || opening < 1) {
        frame = window.requestAnimationFrame(draw);
      } else {
        frame = 0;
      }
    }

    function wake() {
      if (visible && ready && !frame) frame = window.requestAnimationFrame(draw);
    }

    try {
      const vertex = compileShader(context, context.VERTEX_SHADER, vertexSource);
      const fragment = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER);
      program = context.createProgram();
      if (!program) throw new Error("Unable to create shader program");
      context.attachShader(program, vertex);
      context.attachShader(program, fragment);
      context.linkProgram(program);
      if (!context.getProgramParameter(program, context.LINK_STATUS)) {
        throw new Error(context.getProgramInfoLog(program) ?? "Unable to link shader");
      }

      const buffer = context.createBuffer();
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), context.STATIC_DRAW);
      const position = context.getAttribLocation(program, "aPosition");
      context.enableVertexAttribArray(position);
      context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
      uniformLocations = {
        uResolution: context.getUniformLocation(program, "uResolution"),
        uAspect: context.getUniformLocation(program, "uAspect"),
        uTime: context.getUniformLocation(program, "uTime"),
        uOpen: context.getUniformLocation(program, "uOpen"),
        uMode: context.getUniformLocation(program, "uMode"),
        uPointerActive: context.getUniformLocation(program, "uPointerActive"),
        uPointer: context.getUniformLocation(program, "uPointer"),
        uTears: context.getUniformLocation(program, "uTears[0]"),
        uTearLife: context.getUniformLocation(program, "uTearLife[0]"),
      };

      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointerleave", onPointerLeave);

      const urls = [SKY_TEXTURE, variant === "hero" ? PAINTING_TEXTURE : NIGHT_TEXTURE, variant === "hero" ? HAND_TEXTURE : SKY_FALLBACK];
      Promise.all(urls.map((url) => loadTexture(context, url)))
        .then((loaded) => {
          if (!program) return;
          loaded.forEach((item) => textureHandles.push(item.texture));
          context.useProgram(program);
          loaded.forEach((item, index) => {
            context.activeTexture(context.TEXTURE0 + index);
            context.bindTexture(context.TEXTURE_2D, item.texture);
          });
          context.uniform1i(context.getUniformLocation(program, "uSky"), 0);
          context.uniform1i(context.getUniformLocation(program, "uUnder"), 1);
          context.uniform1i(context.getUniformLocation(program, "uHand"), 2);
          context.uniform1f(context.getUniformLocation(program, "uSkyAspect"), loaded[0].aspect);
          context.uniform1f(context.getUniformLocation(program, "uUnderAspect"), loaded[1].aspect);
          openedAt = performance.now();
          ready = true;
          resize();
          wake();
        })
        .catch(() => {
          // Keep the CSS sky image as a graceful fallback when a remote texture is unavailable.
        });

      const observer = "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            visible = Boolean(entries[0]?.isIntersecting);
            if (visible) wake();
            else if (frame) {
              window.cancelAnimationFrame(frame);
              frame = 0;
            }
          }, { rootMargin: "120px" })
        : null;
      observer?.observe(canvas);
      const onResize = () => {
        resize();
        wake();
      };
      window.addEventListener("resize", onResize);

      return () => {
        observer?.disconnect();
        window.removeEventListener("resize", onResize);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointerleave", onPointerLeave);
        if (frame) window.cancelAnimationFrame(frame);
        textureHandles.forEach((texture) => context.deleteTexture(texture));
        if (program) context.deleteProgram(program);
        context.getExtension("WEBGL_lose_context")?.loseContext();
      };
    } catch {
      // WebGL is progressive enhancement; the CSS background remains visible.
      return;
    }
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{ backgroundImage: `url(${SKY_FALLBACK})` }}
    />
  );
}

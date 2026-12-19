import { WORDMARK_PATH } from "@/components/brand/paths";

/**
 * The lake surface: a small WebGL shader that bends the glowing NAKULA name
 * and the lantern light with real ripple slopes. Everything is in CSS pixels
 * with y pointing down, so the DOM lanterns and the water share one space.
 */

export const MAX_RINGS = 14;
export const MAX_LAMPS = 8;

const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float dpr;
uniform float time;
uniform vec4 name;
uniform sampler2D word;
uniform vec4 rings[${MAX_RINGS}];
uniform vec3 lamps[${MAX_LAMPS}];

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr;
  float near = clamp(p.y / size.y, 0., 1.);

  // Slopes of the standing swell. Waves look tighter toward the far bank.
  float tight = mix(.2, .045, pow(near, .55));
  float sway = sin(p.x * .006 + time * .5) * 2.2 + sin(p.x * .017 - time * .33) * 1.1;
  float swellA = sin(p.y * tight + time * 1.15 + sway);
  float swellB = sin(p.y * tight * 2.3 - time * 1.6 + p.x * .011);
  vec2 slope = vec2(swellA * .62 + swellB * .38, swellB * .5) * mix(.35, 1., near);

  // Rings from fingers, pointers and lanterns, flattened by perspective.
  float crest = 0.;
  for (int i = 0; i < ${MAX_RINGS}; i++) {
    vec4 r = rings[i];
    if (r.w <= 0.) continue;
    vec2 d = (p - r.xy) * vec2(1., 2.5);
    float dist = length(d) + .001;
    float front = dist - r.z * 150.;
    float wave = cos(front * .2) * exp(-front * front / 900.) * r.w * exp(-r.z * 1.15);
    slope += d / dist * wave * 2.1;
    crest += max(0., wave);
  }

  // Deep water, darkest under the bank.
  vec3 bank = vec3(.051, .031, .098);
  vec3 mid = vec3(.165, .102, .333);
  vec3 low = vec3(.086, .051, .188);
  vec3 c = mix(bank, mid, smoothstep(0., .34, near));
  c = mix(c, low, smoothstep(.42, 1., near));
  c += vec3(.23, .15, .4) * smoothstep(.45, 1., slope.x * .5 + .5) * .17 * smoothstep(0., .2, near);

  // The name lies on the water as light.
  vec2 uv = (p + slope * vec2(5.2, 3.6) - name.xy) / name.zw;
  float ink = 0.;
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) ink = texture2D(word, uv).a;
  float broken = .9 + .1 * sin(p.y * tight * 1.7 + time * 1.2 + sway * 1.6);
  c = mix(c, vec3(1., .93, .84), ink * broken * .94);

  // Lantern light runs toward the viewer in a broken column.
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    vec3 l = lamps[i];
    if (l.z <= 0.) continue;
    float dy = p.y - l.y;
    float dx = p.x + slope.x * 15. - l.x;
    float spread = l.z * (.34 + max(dy, 0.) / (l.z * 5.));
    float column = exp(-dx * dx / (spread * spread)) * smoothstep(-6., 8., dy) * exp(-max(dy, 0.) / (l.z * 1.15));
    vec2 halo = vec2(dx, dy * 1.7) / (l.z * 1.5);
    c += vec3(1., .62, .27) * (column * (.6 + .4 * swellA) * .85 + exp(-dot(halo, halo)) * .24);
  }

  c += vec3(.95, .8, 1.) * crest * .2;
  gl_FragColor = vec4(c, 1.);
}`;

export interface Ring {
  x: number;
  y: number;
  age: number;
  power: number;
}

export interface Lamp {
  x: number;
  y: number;
  r: number;
}

export interface Water {
  resize: (w: number, h: number, dpr: number, name: { x: number; y: number; w: number; h: number }) => void;
  draw: (time: number, rings: Ring[], lamps: Lamp[]) => void;
  dispose: () => void;
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  return s;
}

/** Returns null when the device has no WebGL; the lake then stays a still gradient. */
export function createWater(canvas: HTMLCanvasElement): Water | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at("size"), dpr: at("dpr"), time: at("time"), name: at("name"), rings: at("rings"), lamps: at("lamps") };
  const texture = gl.createTexture();
  const ringData = new Float32Array(MAX_RINGS * 4);
  const lampData = new Float32Array(MAX_LAMPS * 3);

  return {
    resize(w, h, dpr, name) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, w, h);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform4f(u.name, name.x, name.y, name.w, name.h);
      const art = document.createElement("canvas");
      art.width = Math.min(2048, Math.round(name.w * dpr));
      art.height = Math.round(name.h * dpr);
      const ctx = art.getContext("2d")!;
      // Inset by two units so the edge pixels of the texture stay empty.
      ctx.scale(art.width / 1207, art.height / 189);
      ctx.translate(2, 2);
      ctx.fillStyle = "#fff";
      ctx.fill(new Path2D(WORDMARK_PATH), "evenodd");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    },
    draw(time, rings, lamps) {
      ringData.fill(0);
      rings.slice(0, MAX_RINGS).forEach((r, i) => ringData.set([r.x, r.y, r.age, r.power], i * 4));
      lampData.fill(0);
      lamps.slice(0, MAX_LAMPS).forEach((l, i) => lampData.set([l.x, l.y, l.r], i * 3));
      gl.uniform1f(u.time, time);
      gl.uniform4fv(u.rings, ringData);
      gl.uniform3fv(u.lamps, lampData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

// Ruled lines on a page of soft light. The lines drift slowly and lean away from the pointer.
import { perlin2d } from "@vgpu/wgsl-std/noise/perlin";
import { hash2 } from "@vgpu/wgsl-std/hash";

struct Params { size: vec2f, pointer: vec2f, time: f32, light: f32, paper: vec3f, ink: vec3f }
@group(0) @binding(0) var<uniform> p: Params;

@fragment fn main(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let q = pos.xy / p.size;
  let wide = p.size.x / 1200.0;
  let t = p.time * 0.05;

  let drift = perlin2d(vec2f(q.x * 1.3 * wide + t, q.y * 1.1 - t * 0.7));
  let near = pos.xy - p.pointer;
  let push = exp(-dot(near, near) / 26000.0) * 13.0;
  let y = pos.y + drift * 17.0 + perlin2d(vec2f(q.x * 3.1 * wide - t * 1.6, q.y * 2.0)) * 5.0 + push * sign(near.y + 0.001);

  let gap = 34.0;
  let d = abs(fract(y / gap) - 0.5) * gap;
  let line = 1.0 - smoothstep(0.35, 1.35, gap * 0.5 - d);

  // two lamps, one behind the heading and one behind the preview
  let a = exp(-pow(length((q - vec2f(0.5 + drift * 0.05, 0.2)) * vec2f(1.5, 2.1)), 2.0) * 2.6);
  let b = exp(-pow(length((q - vec2f(0.28 + sin(t * 1.7) * 0.06, 0.72)) * vec2f(1.7, 2.4)), 2.0) * 2.8);
  let glow = a * 0.8 + b * 0.55;
  let fade = smoothstep(0.0, 0.12, q.y) * (1.0 - smoothstep(0.62, 0.98, q.y));

  // the lines thin out behind the heading and its text
  let words = (pos.xy - vec2f(p.size.x * 0.5, 250.0)) / vec2f(min(p.size.x * 0.5, 460.0), 190.0);
  let clear = 1.0 - 0.72 * exp(-pow(dot(words, words), 2.0));

  let grain = (hash2(pos.xy + fract(p.time) * 61.0).x - 0.5) * 0.012;
  let mixed = mix(p.paper, p.ink, (glow * mix(0.17, 0.11, p.light) + line * (0.05 + glow * 0.24) * clear) * fade);
  return vec4f(mixed + grain * fade, 1.0);
}

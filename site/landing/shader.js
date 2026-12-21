// Original pure-MIT GLSL ES 1.00 fragment shaders for Open Design System.
// Copyright (c) 2026 Haoyang (Phil) Li. MIT License.
//
// Two architectural surfaces:
// 1. HERO_FRAGMENT: canted fluted graphite and focus-ring glass ribs.
// 2. FOOTER_FRAGMENT: diagonal fluted glass curtain with pointer spotlight.

export const HERO_FRAGMENT = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_bg;
uniform float u_intensity;
uniform float u_isDark;
uniform float u_angle;
uniform float u_pitch;

float hashNoise(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z) - 0.5;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 pt = (uv - 0.5) * vec2(aspect, 1.0);

  float ca = cos(u_angle);
  float sa = sin(u_angle);
  vec2 rot = vec2(pt.x * ca - pt.y * sa, pt.x * sa + pt.y * ca);

  float freq = max(4.0, u_pitch * 0.92);
  float phase = rot.x * freq;
  float cell = fract(phase);
  float idx = floor(phase);

  // Smooth concave flute profile and sharp specular edge.
  float dome = sin(cell * 3.14159265);
  float slope = cos(cell * 3.14159265);
  float seam = pow(1.0 - dome, 3.6);
  float ridge = smoothstep(0.18, 0.88, cell) * (1.0 - smoothstep(0.88, 0.99, cell));

  // Subtle slow architectural daylight drift across flutes.
  float drift = 0.5 + 0.5 * sin(rot.y * 1.45 - u_time * 0.22 + idx * 0.19);
  float refractedY = uv.y + slope * 0.035;

  // Delicate focus-ring optical arc sweeping across the upper frame.
  vec2 focusCenter = vec2(0.5 + (u_pointer.x - 0.5) * 0.12, 0.78);
  vec2 focusDelta = (vec2(uv.x, refractedY) - focusCenter) * vec2(aspect * 0.72, 1.15);
  float focusDist = length(focusDelta);
  float focusBand = exp(-focusDist * focusDist * 2.1);
  float focusArc = exp(-pow((focusDist - 0.46) * 14.0, 2.0));

  // Keep slight top-center breathing space for the headline.
  float sideLift = smoothstep(0.08, 0.68, abs(uv.x - 0.5) * 2.0);
  float topWeight = smoothstep(0.0, 0.72, uv.y);
  float grain = hashNoise(gl_FragCoord.xy) * (u_isDark > 0.5 ? 0.018 : 0.012);

  vec3 col = u_bg;
  if (u_isDark > 0.5) {
    float body = (ridge * 0.42 + dome * 0.16) * (0.55 + 0.45 * drift);
    float spec = (seam * 0.46 + ridge * focusArc * 0.34) * (0.45 + 0.55 * focusBand);
    col = mix(col, u_colorA, clamp(body * (0.55 + 0.45 * sideLift) * topWeight * u_intensity * 1.65, 0.0, 0.85));
    col += u_colorB * (spec * 0.48 + focusBand * ridge * 0.18 + focusArc * 0.08) * topWeight * u_intensity;
    col -= vec3(0.025) * pow(1.0 - dome, 6.0) * topWeight;
  } else {
    float shade = (ridge * 0.34 + (1.0 - dome) * 0.14) * (0.52 + 0.48 * drift);
    float tint = shade * (0.36 + 0.64 * sideLift) * topWeight * u_intensity * 0.56;
    float edgeTint = (seam * 0.14 + focusArc * ridge * 0.18 + focusBand * ridge * 0.07) * (0.35 + 0.65 * sideLift) * topWeight * u_intensity * 0.55;
    col = mix(col, u_colorA, clamp(tint, 0.0, 0.24));
    col = mix(col, u_colorB, clamp(edgeTint, 0.0, 0.18));
    col += vec3(0.03) * pow(dome, 4.0) * topWeight;
  }

  col = clamp(col + grain, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const FOOTER_FRAGMENT = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_bg;
uniform float u_intensity;
uniform float u_isDark;
uniform float u_angle;
uniform float u_pitch;

float hashNoise(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z) - 0.5;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 pt = (uv - 0.5) * vec2(aspect, 1.0);

  float ca = cos(u_angle);
  float sa = sin(u_angle);
  vec2 rot = vec2(pt.x * ca - pt.y * sa, pt.x * sa + pt.y * ca);

  float freq = max(3.6, u_pitch * 0.74);
  float phase = rot.x * freq;
  float cell = fract(phase);
  float idx = floor(phase);

  float dome = sin(cell * 3.14159265);
  float bevel = smoothstep(0.06, 0.72, cell) * (1.0 - smoothstep(0.84, 0.99, cell));
  float razor = pow(1.0 - dome, 4.4);
  float crease = smoothstep(0.0, 0.06, cell) * (1.0 - smoothstep(0.06, 0.14, cell));

  // Clamp spotlight slightly above the bottom link columns for legibility.
  vec2 spotTarget = vec2(
    mix(0.46, u_pointer.x, 0.65),
    max(0.38, mix(0.56, u_pointer.y, 0.55))
  );
  vec2 refracted = uv + vec2(cos(cell * 3.14159265) * 0.028, 0.0);
  vec2 toSpot = (refracted - spotTarget) * vec2(aspect * 0.82, 1.05);
  float spot = exp(-dot(toSpot, toSpot) * 2.35);

  float sweep = 0.5 + 0.5 * sin(rot.y * 1.9 + u_time * 0.28 - idx * 0.27);
  float edgeFade = smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.82, uv.x);
  float grain = hashNoise(gl_FragCoord.xy) * (u_isDark > 0.5 ? 0.026 : 0.015);

  vec3 col = u_bg;
  if (u_isDark > 0.5) {
    float curtain = (bevel * 0.48 + dome * 0.18) * (0.38 + 0.62 * spot);
    float highlight = (razor * 0.56 + crease * 0.42 + bevel * sweep * 0.28) * (0.28 + 0.72 * spot);
    col = mix(col, u_colorA, clamp(curtain * (0.45 + 0.55 * edgeFade) * u_intensity * 1.45, 0.0, 0.92));
    col += u_colorB * highlight * (0.32 + 0.68 * edgeFade) * u_intensity * 0.92;
    col *= 1.0 - 0.36 * pow(1.0 - dome, 7.0);
  } else {
    float curtain = (bevel * 0.46 + (1.0 - dome) * 0.22) * (0.42 + 0.58 * spot);
    float beam = (bevel * 0.34 + crease * 0.26 + razor * 0.20) * spot * (0.4 + 0.6 * sweep);
    col = mix(col, u_colorA, clamp(curtain * (0.38 + 0.62 * edgeFade) * u_intensity * 0.42, 0.0, 0.32));
    col = mix(col, u_colorB, clamp(beam * (0.35 + 0.65 * edgeFade) * u_intensity * 0.38, 0.0, 0.26));
    col += vec3(0.05) * pow(dome, 3.0) * spot;
  }

  col = clamp(col + grain, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

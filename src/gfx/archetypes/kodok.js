// Kodok edition: every hero is Ade, the Kodok Studio frog, drawn in the game's own pen and pencil.
// The frog keeps the humanoid skeleton and its poses (walk, swing, cast, shoot, evade), so each class keeps its kit:
// the Warden's sword and shield, the Emberwright's staff, the Strider's bow or daggers, the Cyborg's arm cannon.
// Body from the rig (G:\kodok-packs\...\RIG_ade.svg): a wide rounded box, two eye bulges with white eyes and pill
// pupils on top, four short legs, box nub arms, rose cheeks, a wide smile, and the navy beret over the right eye.
import { registerArchetype } from '../passes/entities.js';
import { glsl } from '../shaderlib.js';
import { SKELETON } from './humanoid.js';

registerArchetype({
  id: 'kodok', boundY: 0.8, boundR: 1.08, steps: 64,
  glsl: glsl`
${SKELETON}
const vec3 K_GREEN = vec3(0.471, 0.722, 0.290);
const vec3 K_NAVY = vec3(0.184, 0.208, 0.322);
const vec3 K_WHITE = vec3(0.984, 0.973, 0.941);
const vec3 K_HALF = vec3(0.42, 0.29, 0.26);
const vec3 K_EYE = vec3(0.2, 0.3, 0.05);
vec3 kBody, kAim;
float kAx, kAz;

mat2 kR(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// a point in the frog's body frame: centred on the body, upright along the hip-to-chest line
vec3 kLocal(vec3 p) {
  vec3 q = p - kBody;
  q.yz = kR(-kAx) * q.yz;
  q.xy = kR(kAz) * q.xy;
  return q;
}

void entPose() {
  gCannon = eExtra > 3.5;
  basePose();
  vec3 up = normalize(hChest - hHip);
  kAx = atan(up.z, up.y);
  kAz = atan(up.x, up.y);
  kBody = mix(hHip, hChest, 0.35);
  // a frog's arms are the box nubs at its sides: carry every pose's hands out to the body's edge
  hHandL.x -= 0.2;
  hHandR.x += 0.2;
  kAim = normalize(mix(vec3(0.1, -0.5, 0.75), vec3(0.0, 0.05, 1.0), hDraw));
}

float entMap(vec3 p, out float mat) {
  vec3 q = kLocal(p);
  float body = sdRoundBox(q, K_HALF, 0.1);
  vec3 eL = vec3(-K_EYE.x, K_EYE.y, K_EYE.z), eR = K_EYE;
  float bulge = min(length(q - eL), length(q - eR)) - 0.15;
  float d = smin(body, bulge, 0.035);
  mat = 10.0;

  float white = min(length(q - eL - vec3(0.0, 0.02, 0.085)), length(q - eR - vec3(0.0, 0.02, 0.085))) - 0.1;
  if (white < d) { d = white; mat = 11.0; }

  vec3 bq = q - vec3(-0.2, 0.475, 0.01);
  bq.xy = kR(0.24) * bq.xy;
  float beret = min(sdEllipsoid(bq, vec3(0.2, 0.05, 0.18)), length(bq - vec3(0.0, 0.055, 0.0)) - 0.03);
  if (beret < d) { d = beret; mat = 12.0; }

  // four short legs in a row, two following each foot
  float legs = 1e3;
  for (int i = 0; i < 2; i++) {
    vec3 f = i == 0 ? hFootL : hFootR;
    float side = i == 0 ? -1.0 : 1.0;
    for (int j = 0; j < 2; j++) {
      float ox = side * (j == 0 ? 0.02 : 0.2);
      vec3 top = vec3(kBody.x + f.x * 0.4 + ox, kBody.y - 0.18, kBody.z + f.z * 0.3);
      legs = min(legs, sdCapsule(p, top, f + vec3(ox, -0.02, 0.0), 0.05));
    }
  }
  if (legs < d) { d = legs; mat = 10.0; }

  float nubs = min(sdRoundBox(p - hHandL, vec3(0.075, 0.068, 0.075), 0.035), sdRoundBox(p - hHandR, vec3(0.075, 0.068, 0.075), 0.035));
  if (nubs < d) { d = nubs; mat = 10.0; }

  // the class kit, held in the nubs
  float metal = 1e3, wood = 1e3, glow = 1e3, shield = 1e3;
  if (eExtra < 0.5) {
    float big = gearBit(2.0);
    metal = sdTaper(p, hHandR + hBlade * 0.1, hHandR + hBlade * mix(0.82, 1.16, big), mix(0.042, 0.056, big), 0.014);
    vec3 side = normalize(cross(hBlade, vec3(0.0, 0.0, 1.0)) + 1e-3);
    wood = min(sdCapsule(p, hHandR - hBlade * mix(0.07, 0.2, big), hHandR + hBlade * 0.08, 0.03),
               sdCapsule(p, hHandR + hBlade * 0.1 - side * 0.1, hHandR + hBlade * 0.1 + side * 0.1, 0.028));
    if (gearBit(1.0) > 0.5) {
      vec3 sq = p - hHandL - vec3(-0.05, 0.02, 0.07);
      shield = max(length(sq.xy * vec2(1.0, 0.86)) - 0.23, abs(sq.z) - 0.028) - 0.008;
    }
  } else if (eExtra > 1.5 && eExtra < 2.5) {
    vec3 st = hHandR + vec3(0.02, 0.0, 0.05);
    wood = sdCapsule(p, st - vec3(0.0, 0.5, 0.0), st + vec3(0.0, 0.85, 0.0), 0.03);
    glow = length(p - st - vec3(0.0, 0.95, 0.0)) - 0.09;
  } else if (eExtra > 2.5 && eExtra < 3.5) {
    if (gearBit(4.0) > 0.5) {
      metal = sdTaper(p, hHandR + hBlade * 0.08, hHandR + hBlade * 0.44, 0.032, 0.008);
      wood = sdCapsule(p, hHandR - hBlade * 0.05, hHandR + hBlade * 0.07, 0.028);
    } else {
      vec3 b = p - hHandL;
      float bend = 0.55 - 0.08 * hDraw;
      float arc = length(vec2(length(b.yz - vec2(0.0, -bend)) - bend, b.x)) - 0.028;
      wood = max(arc, -(b.z + 0.3));
      vec3 top = hHandL + vec3(0.0, 0.49, -0.3), low = hHandL + vec3(0.0, -0.49, -0.3);
      vec3 pullTo = mix((top + low) * 0.5, hHandR, hDraw);
      metal = min(sdCapsule(p, top, pullTo, 0.007), sdCapsule(p, pullTo, low, 0.007));
      if (hDraw > 0.05) metal = min(metal, sdCapsule(p, hHandR, hHandL + normalize(hHandL - hHandR) * 0.18, 0.011));
    }
  } else if (eExtra > 3.5) {
    // the Cyborg's arm cannon, slung on the right nub and raised to fire
    vec3 m0 = hHandR - kAim * 0.08, m1 = hHandR + kAim * 0.34;
    metal = sdTaper(p, m0, m1, 0.085, 0.072);
    metal = max(metal, -sdCapsule(p, m1 - kAim * 0.05, m1 + kAim * 0.06, 0.04));
    glow = length(p - (m1 - kAim * 0.02)) - 0.04 * (1.0 + hDraw);
  }
  if (metal < d) { d = metal; mat = 6.0; }
  if (wood < d) { d = wood; mat = 7.0; }
  if (glow < d) { d = glow; mat = 8.0; }
  if (shield < d) { d = shield; mat = 9.0; }
  return d;
}

// eyes: open with pill pupils, or shut, or happy arcs, or crosses, by the face the game asks for
void kEye(vec3 q, inout Surf s) {
  float face = faceOf();
  float side = q.x < 0.0 ? -1.0 : 1.0;
  vec3 e = q - vec3(side * K_EYE.x, K_EYE.y + 0.02, K_EYE.z + 0.085);
  s.albedo = K_WHITE; s.cover = 0.06; s.wrap = 0.3;
  if (e.z < 0.0) return;
  bool open = face < 1.5 || face > 3.5 && face < 5.5;
  float blink = step(0.965, fract(uTime * 0.27 + eLook.x)) * (open ? 1.0 : 0.0);
  if (face > 5.5) {
    s.ink = (penLine(e.y - e.x) + penLine(e.y + e.x)) * step(abs(e.x), 0.05) * step(abs(e.y), 0.05);
  } else if (face > 2.5 && face < 3.5) {
    s.albedo = K_GREEN; s.cover = 0.85;
    s.ink = penLine(e.y - 0.02 + 9.0 * e.x * e.x) * step(abs(e.x), 0.07);
  } else if (!open || blink > 0.5) {
    s.albedo = K_GREEN; s.cover = 0.85;
    s.ink = penLine(e.y + 0.01 - 6.0 * e.x * e.x) * step(abs(e.x), 0.07);
  } else {
    vec2 pc = e.xy - vec2(0.004 * side, -0.004);
    float pupil = face > 4.5 ? step(length(pc), 0.026) : step(length(pc / vec2(0.024, 0.05)), 1.0);
    if (face > 0.5 && face < 1.5) pupil *= step(pc.y, 0.02);
    float glint = step(length(pc - vec2(-0.008, 0.022)), 0.009);
    if (pupil > 0.5 && glint < 0.5) { s.albedo = INK_BLACK; s.cover = 1.0; s.solid = 1.0; }
    if (face > 0.5 && face < 1.5) s.ink = penLine(e.y - 0.025) * step(abs(e.x), 0.08);
  }
}

// the face on the front of the body: smile, cheeks, and the mouth each expression needs
void kFront(vec3 q, inout Surf s) {
  float face = faceOf();
  vec2 mo = vec2(q.x, q.y + 0.02);
  float ink = 0.0, fill = 0.0, rim = 0.0, tongue = 0.0;
  if (face < 0.5) {
    ink = penLine(mo.y + 0.07 - 1.7 * mo.x * mo.x) * step(abs(mo.x), 0.2);
  } else if (face < 1.5) {
    ink = penLine(mo.y + 0.02) * step(abs(mo.x), 0.1);
  } else if (face < 2.5) {
    ink = penLine(mo.y + 0.02 - 0.02 * sin(mo.x * 90.0)) * step(abs(mo.x), 0.12);
  } else if (face < 3.5) {
    float top = 0.0, bot = -0.13 + 3.0 * mo.x * mo.x;
    fill = step(mo.y, top) * step(bot, mo.y) * step(abs(mo.x), 0.2);
    rim = max(penLine(mo.y - top) * step(abs(mo.x), 0.2), penLine(mo.y - bot) * step(abs(mo.x), 0.2));
    tongue = step(length((mo - vec2(0.0, -0.09)) / vec2(0.07, 0.03)), 1.0);
  } else if (face < 4.5) {
    ink = penLine(mo.y + 0.03 + 1.4 * mo.x * mo.x) * step(abs(mo.x), 0.12);
  } else if (face < 5.5) {
    vec2 r = vec2(0.04, 0.05);
    fill = step(length((mo + vec2(0.0, 0.03)) / r), 1.0);
    rim = penLine((length((mo + vec2(0.0, 0.03)) / r) - 1.0) * r.x);
  } else {
    ink = penLine(mo.y + 0.02) * step(abs(mo.x), 0.1);
  }
  s.ink = max(s.ink, max(ink, rim));
  vec2 c = vec2(abs(q.x) - 0.3, q.y + 0.07);
  float cheek = step(length(c * vec2(1.0, 1.8)), 0.06);
  float ticks = smoothstep(0.3, 0.1, abs(fract((c.x * 0.9 + c.y * 0.45) * 46.0) - 0.5)) * cheek;
  if (ticks > 0.1) { s.albedo = P_ROSE; s.cover = ticks * 0.9; }
  if (fill > 0.5) { s.albedo = tongue > 0.5 ? P_ROSE : P_UMBER * 0.6; s.cover = 1.0; s.solid = 1.0; s.ink = 0.0; }
}

void entSurf(vec3 p, float mat, inout Surf s) {
  int m = int(mat + 0.5);
  if (m == 10) {
    s.albedo = K_GREEN; s.cover = 0.86; s.wrap = 0.3;
    vec3 q = kLocal(p);
    if (q.z > K_HALF.z - 0.04 && abs(q.x) < K_HALF.x && q.y < K_HALF.y - 0.06 && q.y > -K_HALF.y + 0.05) kFront(q, s);
    // a few darker marks on the skin, as in the rig
    vec2 mk = vec2(q.x - 0.3, q.y + 0.17);
    if (q.z > K_HALF.z - 0.04) s.ink = max(s.ink, 0.5 * penLine(mk.y - 0.8 * mk.x) * step(abs(mk.x), 0.035));
  } else if (m == 11) {
    kEye(kLocal(p), s);
  } else if (m == 12) {
    s.albedo = K_NAVY; s.cover = 0.92;
  } else if (m == 6) { s.albedo = P_SLATE; s.cover = eExtra > 3.5 ? 0.45 : 0.1; s.ink = 0.0; }
  else if (m == 7) { s.albedo = P_BARK; s.cover = 0.8; }
  else if (m == 9) {
    vec3 sq = p - hHandL - vec3(-0.05, 0.02, 0.07);
    float r = length(sq.xy * vec2(1.0, 0.86));
    s.albedo = r < 0.06 ? P_SLATE : eColB;
    s.cover = r < 0.06 ? 0.2 : 0.86;
    s.ink = max(penLine(r - 0.2) * 0.9, penLine(r - 0.06) * 0.7);
  }
  else { s.albedo = eExtra > 3.5 ? vec3(0.36, 0.92, 1.0) : P_SKY; s.cover = 0.1; s.glow = 1.0; }
}
`,
});

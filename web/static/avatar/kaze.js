/* Kaze's body: her Tripo model drawn live as a flat, hand-drawn-looking character.
 *
 *  - cel shading in three tones with halftone dots, an ink outline that "boils", a neon rim
 *  - poses change 12 times a second (animation "on twos"), like drawn animation
 *  - arms, legs and head are moved by the shader from where each vertex sits on the body (the model has no skeleton)
 *  - a beaded demon tail is added in code (the model has none)
 *  - a glitch pass (colour split, torn rows, drop-outs) runs on teleports and now and then
 *
 *  import { createKaze } from '/static/avatar/kaze.js';
 *  const kaze = await createKaze(container, { mode: 'app' | 'overlay', skin: 'neon' | 'blue' });
 *  kaze.setState('idle' | 'listen' | 'think' | 'talk');
 */
import * as THREE from '/static/vendor/three.module.min.js';

const STEP = 1 / 12;
const W = 200, H = 270;                      // her canvas, in CSS pixels (she is moved around by moving it)
const VIEW_H = 1.62, VIEW_Y = 0.60;          // world units shown top to bottom, and the height the view centres on

const RIG = /* glsl */`
uniform float uLeg, uArm, uRaise, uSquash;
uniform vec3 uHead;
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
// The body by height (measured on the model): legs below 0.24, hands and arms outside |x| 0.15 up to the
// shoulders at 0.50, neck at 0.56, head above. Each part turns about its own joint.
vec3 rig(vec3 p, inout vec3 n) {
  float side = p.x < 0. ? -1. : 1.;
  float ax = abs(p.x);
  float leg = (1. - smoothstep(.19, .26, p.y)) * smoothstep(0., .03, ax) * (1. - smoothstep(.14, .15, ax));
  if (leg > 0.) {
    mat3 r = rotX(-side * uLeg * leg);
    vec3 pivot = vec3(side * .06, .24, 0.);
    p = pivot + r * (p - pivot); n = r * n;
    p.y += max(0., side * uLeg) * .05 * leg;
  }
  float arm = smoothstep(.140, .165, ax) * (1. - smoothstep(.47, .54, p.y));
  if (arm > 0.) {
    mat3 r = rotX(side * uArm * arm) * rotZ(side * uRaise * arm);
    vec3 pivot = vec3(side * .16, .50, 0.);
    p = pivot + r * (p - pivot); n = r * n;
  }
  float head = smoothstep(.52, .60, p.y);
  if (head > 0.) {
    mat3 r = rotY(uHead.y * head) * rotX(uHead.x * head) * rotZ(uHead.z * head);
    vec3 pivot = vec3(0., .56, 0.);
    p = pivot + r * (p - pivot); n = r * n;
  }
  float wide = inversesqrt(uSquash);
  return vec3(p.x * wide, p.y * uSquash, p.z * wide);
}`;

const TOON = /* glsl */`
uniform float uSkin, uDot;
uniform vec3 uLight;
varying vec3 vNormal, vView;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// three flat tones; the half-lit band is filled with halftone dots instead of a soft gradient
vec3 toon(vec3 dark, vec3 mid, vec3 light) {
  float l = dot(normalize(vNormal), normalize(uLight));
  vec2 cell = fract(gl_FragCoord.xy / uDot) - .5;
  float dots = step(length(cell), .16 + .22 * smoothstep(-.25, .12, l));
  vec3 c = mix(dark, mid, l < .12 ? dots * step(-.25, l) : 1.);
  return mix(c, light, step(.62, l));
}
float rim() {
  float edge = 1. - max(dot(normalize(vNormal), normalize(-vView)), 0.);
  return step(.72, edge) * step(-.1, dot(normalize(vNormal), normalize(uLight)));
}
vec3 finish(vec3 c) { return pow(max(c, 0.), vec3(1. / 2.2)); }`;

const BODY_VERT = RIG + /* glsl */`
varying vec3 vNormal, vView; varying vec2 vUv;
void main() {
  vec3 n = normal;
  vec3 p = rig(position, n);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vNormal = normalMatrix * n; vView = mv.xyz; vUv = uv;
  gl_Position = projectionMatrix * mv;
}`;

const BODY_FRAG = TOON + /* glsl */`
uniform sampler2D map;
varying vec2 vUv;
void main() {
  vec3 t = texture2D(map, vUv).rgb;
  float lum = dot(t, vec3(.2126, .7152, .0722));
  float hi = max(t.r, max(t.g, t.b)), lo = min(t.r, min(t.g, t.b));
  float sat = hi > 0. ? (hi - lo) / hi : 0.;
  // measured on her texture: skin sits at luminance .30-.47, her drawn marks at .10-.22, her eyes at .52-.56
  float ink = 1. - smoothstep(.17, .28, lum);                       // eyeliner, tattoo, stitches
  float white = smoothstep(.475, .525, lum) + 0. * sat;             // her eyes
  vec3 blue = toon(t * .42 * vec3(.75, .7, 1.25), t * .82, min(t * 1.12, vec3(1.)));
  vec3 neon = toon(vec3(.012, .008, .03), vec3(.045, .028, .095), vec3(.10, .065, .19));
  neon = mix(neon, vec3(1., .13, .34) * 1.5, ink);
  neon = mix(neon, vec3(.42, 1., .95) * 1.35, white);
  vec3 c = mix(blue, neon, uSkin);
  c += mix(vec3(.9, .95, 1.) * .35, vec3(.2, .95, .9) * .8, uSkin) * rim();
  gl_FragColor = vec4(finish(c), 1.);
}`;

const FLAT_VERT = /* glsl */`
varying vec3 vNormal, vView;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vNormal = normalMatrix * normal; vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FLAT_FRAG = TOON + /* glsl */`
uniform vec3 uBlue, uNeon; uniform float uGlow;
void main() {
  vec3 blue = toon(uBlue * .42 * vec3(.75, .7, 1.25), uBlue * .82, min(uBlue * 1.12, vec3(1.)));
  vec3 neon = mix(toon(vec3(.012, .008, .03), vec3(.045, .028, .095), vec3(.10, .065, .19)), uNeon * 1.5, uGlow);
  vec3 c = mix(blue, neon, uSkin);
  c += mix(vec3(.9, .95, 1.) * .35, vec3(.2, .95, .9) * .8, uSkin) * rim() * (1. - uGlow);
  gl_FragColor = vec4(finish(c), 1.);
}`;

const LINE_VERT = RIG + /* glsl */`
uniform float uWidth, uBoil, uRigged;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 n = normal;
  vec3 p = uRigged > .5 ? rig(position, n) : position;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vec3 vn = normalize(normalMatrix * n);
  mv.xy += normalize(vn.xy + 1e-5) * uWidth * (.8 + .5 * hash(floor(position.xy * 22.) + uBoil)) * step(1e-4, length(vn.xy));
  gl_Position = projectionMatrix * mv;
}`;

const LINE_FRAG = /* glsl */`
uniform float uSkin;
void main() { gl_FragColor = vec4(pow(mix(vec3(.012, .008, .03), vec3(1., .10, .32), uSkin), vec3(1. / 2.2)), 1.); }`;

const POST_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const POST_FRAG = /* glsl */`
uniform sampler2D tScene; uniform float uGlitch, uSeed, uSplit, uFade; uniform vec2 uRes;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  float row = floor(uv.y * mix(46., 13., uGlitch));
  float torn = step(.5, hash(vec2(row + 7., uSeed)));
  uv.x += (hash(vec2(row, uSeed)) - .5) * .34 * uGlitch * torn;              // rows torn sideways
  float split = (uSplit + 16. * uGlitch) / uRes.x;                           // colour plates out of register
  vec4 r = texture2D(tScene, uv + vec2(split, 0.)), g = texture2D(tScene, uv), b = texture2D(tScene, uv - vec2(split, 0.));
  float a = max(g.a, max(r.a, b.a) * .9);
  vec3 c = vec3(r.r * r.a, g.g * g.a, b.b * b.a);
  c *= .93 + .07 * sin(gl_FragCoord.y * 1.5708);                             // faint scan lines
  a *= 1. - uGlitch * step(.78, hash(vec2(row, uSeed + 3.)));                // rows dropping out
  gl_FragColor = vec4(c, a) * uFade;
}`;

async function loadBody() {
  const [info, bin] = await Promise.all([
    fetch('/static/avatar/body.json').then((r) => r.json()),
    fetch('/static/avatar/body.bin').then((r) => r.arrayBuffer()),
  ]);
  const n = info.vertices;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, 0, n * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bin, n * 12, n * 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, n * 24, n * 2), 2));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, n * 32, info.indices), 1));
  const map = await new THREE.TextureLoader().loadAsync('/static/avatar/skin.jpg');
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  return { geometry, map };
}

export async function createKaze(container, options = {}) {
  const mode = options.mode || 'app';
  const scale = options.scale || 1;                    // on screen she is W*scale by H*scale CSS pixels
  const CW = W * scale, CH = H * scale;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${CW}px;height:${CH}px;pointer-events:none;will-change:transform`;
  container.append(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true });
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;      // the shaders do their own gamma
  renderer.setClearColor(0x000000, 0);
  const target = new THREE.WebGLRenderTarget(W * ratio, H * ratio, { samples: 4, depthBuffer: true });

  const aspect = W / H;
  const camera = new THREE.OrthographicCamera(-VIEW_H * aspect / 2, VIEW_H * aspect / 2, VIEW_Y + VIEW_H / 2, VIEW_Y - VIEW_H / 2, 0.1, 20);
  camera.position.set(0, 0, 6);

  const skin = { value: options.skin === 'neon' ? 1 : 0 };   // hologram blue unless the dark neon skin is asked for
  const shared = { uSkin: skin, uLight: { value: new THREE.Vector3(-0.45, 0.62, 0.64) }, uDot: { value: 5 * ratio } };
  const rig = { uLeg: { value: 0 }, uArm: { value: 0 }, uRaise: { value: 0 }, uSquash: { value: 1 }, uHead: { value: new THREE.Vector3() } };
  const line = { uWidth: { value: 0.011 }, uBoil: { value: 0 } };

  const { geometry, map } = await loadBody();
  const scene = new THREE.Scene();
  const kaze = new THREE.Group();            // everything that is her
  scene.add(kaze);
  kaze.add(new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { ...shared, ...rig, map: { value: map } }, vertexShader: BODY_VERT, fragmentShader: BODY_FRAG })));
  const outline = (geo, rigged) => new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...shared, ...rig, ...line, uRigged: { value: rigged ? 1 : 0 } },
    vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, side: THREE.BackSide }));
  kaze.add(outline(geometry, true));

  // the tail the model lacks: beads shrinking toward a spade tip
  const BEADS = 12;
  const bead = new THREE.SphereGeometry(1, 14, 10);
  const tip = new THREE.ConeGeometry(1, 2.2, 4);
  const flat = (glow) => new THREE.ShaderMaterial({
    uniforms: { ...shared, uBlue: { value: new THREE.Color(0.30, 0.52, 0.80) }, uNeon: { value: new THREE.Color(1, 0.13, 0.34) }, uGlow: { value: glow } },
    vertexShader: FLAT_VERT, fragmentShader: FLAT_FRAG });
  const tail = [];
  for (let i = 0; i <= BEADS; i++) {
    const last = i === BEADS;
    const part = new THREE.Group();
    part.add(new THREE.Mesh(last ? tip : bead, flat(last || i % 3 === 2 ? 1 : 0)), outline(last ? tip : bead, false));
    part.children[1].scale.setScalar(1.0);
    const size = last ? 0.036 : 0.036 - i * 0.0016;
    part.scale.setScalar(size);
    part.userData.size = size;
    kaze.add(part);
    tail.push(part);
  }

  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tScene: { value: target.texture }, uGlitch: { value: 0 }, uSeed: { value: 0 }, uSplit: { value: 0.9 * ratio },
                uFade: { value: 1 }, uRes: { value: new THREE.Vector2(W * ratio, H * ratio) } },
    vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  const postScene = new THREE.Scene();
  postScene.add(post);
  const flatCamera = new THREE.Camera();

  // ---- where she is and what she is doing ----
  const S = { state: 'idle', x: 0, y: 0, tx: 0, facing: 1, hang: false, level: 0, glitch: 0, hidden: 0,
              walk: 0, nextMove: 3, nextTwitch: 2, jump: null, clock: 0, tick: -1, running: true };
  const area = () => ({ w: container.clientWidth, h: container.clientHeight });
  const floorY = () => area().h - CH + 8 * scale;                           // her feet sit on the bottom edge
  const span = () => Math.max(0, area().w - CW);                            // how far right her canvas may go
  S.x = S.tx = Math.max(0, span() - 4);
  S.y = floorY();

  function teleport(x, hang) {
    S.jump = { at: S.clock + 3 * STEP, x, hang: !!hang };       // glitch out, move, glitch back in
    S.glitch = 1;
  }
  function wander() {
    const roll = Math.random();
    if (mode === 'overlay' && roll < 0.3) teleport(Math.random() * span(), Math.random() < 0.5);
    else if (roll < 0.45) teleport(Math.random() * span(), false);
    else if (!S.hang) S.tx = Math.random() * span();
    S.nextMove = S.clock + 5 + Math.random() * (mode === 'overlay' ? 12 : 9);
  }

  function pose(t) {
    const u = rig, moving = Math.abs(S.tx - S.x) > 2 && !S.hang;
    let head = [0, 0, 0], leg = 0, arm = 0, raise = 0.04, squash = 1 + 0.018 * Math.sin(t * 2.4), lean = 0, turn = 0, lift = 0;
    if (moving) {
      const dir = Math.sign(S.tx - S.x);
      S.facing = dir;
      S.x += dir * Math.min(Math.abs(S.tx - S.x), 150 * scale * STEP);        // pixels per step
      S.walk += STEP * 9.5;
      leg = 0.62 * Math.sin(S.walk); arm = -0.55 * Math.sin(S.walk);
      lift = 0.028 * Math.abs(Math.cos(S.walk)); lean = 0.07 * Math.sin(S.walk); turn = dir * 0.95;
      head = [0.05, dir * -0.35, 0];
    } else if (S.state === 'listen') {
      head = [-0.08, 0, 0.2 + 0.03 * Math.sin(t * 3)]; raise = 0.22; squash = 1.03;
    } else if (S.state === 'think') {
      head = [0.24, 0.5 * Math.sin(t * 0.9), -0.1]; arm = 0.35; raise = 0.1;
      if (Math.abs(S.tx - S.x) <= 2 && mode === 'app') S.tx = Math.max(0, Math.min(span(), S.x + (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 90) * scale));
    } else if (S.state === 'talk') {
      const beat = S.level > 0 ? S.level : 0.5 + 0.5 * Math.sin(t * 11);
      squash = 1 + 0.05 * beat; head = [-0.06 * beat, 0.25 * Math.sin(t * 1.7), 0.1 * Math.sin(t * 2.3)];
      raise = 0.25 + 0.3 * beat * Math.max(0, Math.sin(t * 3.1)); arm = 0.2 * Math.sin(t * 2.2);
    } else {
      head = [0.03 * Math.sin(t * 1.3), 0.3 * Math.sin(t * 0.5), 0.06 * Math.sin(t * 0.8)];
      arm = 0.06 * Math.sin(t * 1.6);
    }
    if (S.hang) { head[2] += 0.12 * Math.sin(t * 1.5); lean = 0.16 * Math.sin(t * 1.5); raise = 0.5; }
    u.uLeg.value = leg; u.uArm.value = arm; u.uRaise.value = raise; u.uSquash.value = squash;
    u.uHead.value.set(head[0], head[1], head[2]);

    kaze.rotation.set(0, turn, S.hang ? Math.PI + lean : lean);
    kaze.position.set(0, S.hang ? 1.2 : lift, 0);

    // tail: out to her left and up, swaying; the wave runs down the beads
    let px = 0.05, py = 0.29, pz = -0.13, angle = -0.42;
    for (let i = 0; i < tail.length; i++) {
      const k = i / (tail.length - 1);
      // it leaves low behind her hip, clears her hand, then hooks upward; the sway travels down the beads
      angle += 0.07 + 0.034 * i + 0.09 * Math.sin(t * 2.2 - i * 0.6) + (moving ? 0.07 * Math.sin(S.walk - i * 0.5) : 0) + (S.state === 'listen' ? 0.04 : 0);
      const reach = tail[i].userData.size * 2.0;
      px += Math.cos(angle) * reach; py += Math.sin(angle) * reach; pz -= 0.012 * (1 - k);
      tail[i].position.set(px, py, pz);
      if (i === tail.length - 1) tail[i].rotation.set(0, 0, angle - Math.PI / 2);
    }
  }

  function frame(now) {
    if (!S.running) return;
    requestAnimationFrame(frame);
    S.clock = now / 1000;
    const tick = Math.floor(S.clock / STEP);
    const glitching = S.glitch > 0.01;
    if (tick === S.tick && !glitching) return;                  // nothing new to draw: poses change 12 times a second
    if (tick !== S.tick) {
      S.tick = tick;
      const t = tick * STEP;
      if (S.jump && S.clock >= S.jump.at) { S.x = S.tx = S.jump.x; S.hang = S.jump.hang; S.jump = null; S.glitch = 0.85; }
      if (S.clock > S.nextMove && S.state !== 'listen' && S.state !== 'talk') wander();
      if (S.clock > S.nextTwitch) { S.glitch = Math.max(S.glitch, 0.35); S.nextTwitch = S.clock + 4 + Math.random() * 7; }
      pose(t);
      line.uBoil.value = Math.floor(tick / 2);
      S.y = S.hang ? (mode === 'app' ? 0 : 30) : floorY();
      canvas.style.transform = `translate3d(${Math.round(S.x)}px, ${Math.round(S.y)}px, 0)`;
    }
    post.material.uniforms.uGlitch.value = S.jump ? 1 : S.glitch;
    post.material.uniforms.uSeed.value = Math.floor(S.clock * 24);
    if (!S.jump) S.glitch *= 0.72;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, flatCamera);
  }
  requestAnimationFrame(frame);

  return {
    canvas,
    setState(state) { if (state !== S.state) { S.state = state; S.glitch = Math.max(S.glitch, 0.3); if (state === 'talk' || state === 'listen') S.tx = S.x; } },
    setLevel(level) { S.level = Math.max(0, Math.min(1, level)); },
    setSkin(name) { skin.value = name === 'neon' ? 1 : 0; },
    teleport,
    destroy() { S.running = false; renderer.dispose(); target.dispose(); canvas.remove(); },
  };
}

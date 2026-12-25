// The auditorium on cup day, modelled from photos. Scrolling moves the camera from
// one [data-shot] section to the next. Purely decorative: if anything here fails,
// the page is a plain dark one with the same content.
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

const canvas = document.getElementById("hall");
const logo = new Image();
logo.src = "/img/logo.webp";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!navigator.connection?.saveData) {
  document.documentElement.classList.add("hall-on"); // gives the sections their full height
  Promise.all([import(THREE_URL), logo.decode(), document.fonts?.ready]).then(([T]) => build(T)).catch(withoutHall);
}

function withoutHall() {
  document.documentElement.classList.remove("hall-on");
  canvas.remove();
}

function build(T) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  scene.background = new T.Color(0x000000);
  scene.fog = new T.Fog(0x080102, 18, 46);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 80);

  const mat = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const add = (geo, material, x, y, z, parent = scene) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const texture = (w, h, paint) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };

  const wood = mat(0xffffff, {
    roughness: 0.6,
    map: texture(256, 256, (g) => {
      g.fillStyle = "#a8662f";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${i % 2 ? "70,32,8" : "214,146,82"},${Math.random() * 0.16})`;
        g.fillRect(Math.random() * 256, 0, 1 + Math.random() * 3, 256);
      }
    }),
  });
  const trim = mat(0x7a451c, { roughness: 0.6 });
  const redPanel = mat(0x9c1420);
  const carpet = mat(0x9a8d7e, { roughness: 1 });
  const black = mat(0x131214, { roughness: 0.55 });

  const H = 7, WALL = -5;

  // Side wings: two rows of framed red panels
  function wing(side) {
    const w = new T.Group();
    w.position.set(side * 12.9, 0, 0.15);
    w.rotation.y = -side * 0.72;
    scene.add(w);
    add(box(16, H, 0.2), wood, 0, H / 2, 0, w);
    for (let i = 0; i < 8; i++) {
      for (const [y, h] of [[4.7, 2.5], [1.9, 1.9]]) {
        add(box(1.16, h + 0.16, 0.08), trim, i * 2 - 7, y, 0.11, w);
        add(box(1, h, 0.08), redPanel, i * 2 - 7, y, 0.15, w);
      }
    }
  }
  wing(-1);
  wing(1);

  // Wall behind the stage
  add(box(14.4, H, 0.2), wood, 0, H / 2, WALL);
  add(box(5.2, 2, 0.06), mat(0x6e1a1c), 0, 1.5, WALL + 0.12);
  for (const x of [-1.3, 0, 1.3]) add(box(0.05, 2, 0.08), trim, x, 1.5, WALL + 0.13);
  for (const s of [-1, 1]) {
    add(box(2.7, 5.6, 0.08), trim, s * 5.2, 3.4, WALL + 0.11);
    add(box(2.5, 5.4, 0.08), mat(0x7c1a1e), s * 5.2, 3.4, WALL + 0.15);
    add(box(0.05, 5.4, 0.1), trim, s * 5.2, 3.4, WALL + 0.17);
  }

  // Soft pools of light, used for the wall lamps and the ceiling
  const glowMap = texture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.3, "rgba(255,255,255,.42)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const glows = [];
  const glow = (w, h, color, x, y, z) => {
    const material = new T.MeshBasicMaterial({
      map: glowMap, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
    });
    glows.push(material);
    return add(new T.PlaneGeometry(w, h), material, x, y, z);
  };
  for (const s of [-1, 1]) {
    const x = s * 3.1;
    add(box(0.8, H, 0.24), wood, x, H / 2, WALL + 0.14);                    // column
    add(box(0.2, 0.34, 0.12), new T.MeshBasicMaterial({ color: 0xffdf9e }), x, 3, WALL + 0.32);
    glow(0.95, 2.6, 0xffa23c, x, 3, WALL + 0.4);                            // lamp
    add(box(0.55, 0.85, 0.45), black, s * 3.1, 5.5, WALL + 0.5);            // speaker
    glow(3.8, 2.4, 0xffc88a, s * 3.6, H - 0.03, WALL + 1.7).rotation.x = Math.PI / 2;
  }

  // Projector screen
  const SCREEN = { w: 4.5, h: 3.4, y: 4.15, z: WALL + 0.3 };
  add(box(SCREEN.w + 0.16, SCREEN.h + 0.16, 0.06), black, 0, SCREEN.y, SCREEN.z - 0.05);
  add(box(SCREEN.w + 0.4, 0.16, 0.2), mat(0xb9b4ac), 0, SCREEN.y + SCREEN.h / 2 + 0.14, SCREEN.z);
  const drapes = (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const f = 0.5 + 0.5 * Math.sin(x * 0.105 + Math.sin(x * 0.022) * 2);
      g.fillStyle = `rgb(${50 + f * 62},${2 + f * 5},${7 + f * 9})`;
      g.fillRect(x, 0, 1, h);
    }
  };
  const logoSlide = texture(1024, 774, (g, w, h) => {
    drapes(g, w, h);
    for (const [x, dir] of [[0, 1], [w, -1]]) { // stage beams from the top corners
      const beam = g.createLinearGradient(x, 0, x + dir * 340, 460);
      beam.addColorStop(0, "rgba(255,225,205,.5)");
      beam.addColorStop(1, "rgba(255,225,205,0)");
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + dir * 80, 0);
      g.lineTo(x + dir * 420, 500);
      g.lineTo(x + dir * 140, 540);
      g.fill();
    }
    const shade = g.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, 660);
    shade.addColorStop(0, "rgba(16,0,3,.62)");
    shade.addColorStop(1, "rgba(16,0,3,.1)");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    const lh = h * 0.92, lw = (lh * logo.naturalWidth) / logo.naturalHeight;
    g.drawImage(logo, (w - lw) / 2, (h - lh) / 2, lw, lh);
  });
  logoSlide.anisotropy = 4;
  const logoOnScreen = new T.MeshBasicMaterial({ map: logoSlide, fog: false, toneMapped: false });
  add(new T.PlaneGeometry(SCREEN.w, SCREEN.h), logoOnScreen, 0, SCREEN.y, SCREEN.z);

  // Ceiling projector
  add(new T.CylinderGeometry(0.03, 0.03, 0.6, 8), black, 0, 6.75, -1);
  add(box(0.6, 0.2, 0.45), black, 0, 6.42, -1);

  // Floor and curved stage
  add(new T.PlaneGeometry(70, 60), carpet, 0, 0, 10).rotation.x = -Math.PI / 2;
  const STAGE = { r: 7.6, z: -7.4, h: 0.6 };
  add(new T.CylinderGeometry(STAGE.r, STAGE.r, STAGE.h, 80), mat(0x7d5632), 0, STAGE.h / 2, STAGE.z);
  add(new T.CircleGeometry(STAGE.r - 0.08, 80), mat(0xc48d4c, { roughness: 0.4 }), 0, STAGE.h + 0.005, STAGE.z)
    .rotation.x = -Math.PI / 2;

  // A desk and chairs on each side
  for (const s of [-1, 1]) {
    const desk = new T.Group();
    desk.position.set(s * 3.6, STAGE.h, -2.9);
    desk.rotation.y = -s * 0.16;
    scene.add(desk);
    add(box(2.5, 0.8, 0.8), wood, 0, 0.4, 0, desk);
    add(box(2.62, 0.06, 0.95), trim, 0, 0.83, 0, desk);
    for (const x of [-0.8, 0, 0.8]) add(box(0.62, 0.5, 0.04), trim, x, 0.42, 0.41, desk);
    for (const x of [-0.6, 0.6]) {
      add(box(0.55, 0.75, 0.12), black, x, 1, -0.85, desk);
      add(box(0.55, 0.12, 0.5), black, x, 0.5, -0.65, desk);
      add(new T.CylinderGeometry(0.012, 0.012, 0.34, 6), black, x, 1.02, 0.1, desk).rotation.x = -0.5;
    }
  }

  // The cup, centre stage
  const CUP = { y: STAGE.h + 0.8, z: -1.5 };
  add(box(0.62, 0.8, 0.62), black, 0, STAGE.h + 0.4, CUP.z);
  const goldMat = mat(0xf8a11a, { roughness: 0.28, metalness: 0.35, emissive: 0x6a3500, emissiveIntensity: 0.55, side: T.DoubleSide });
  const profile = [[0, 0], [0.2, 0], [0.2, 0.06], [0.07, 0.12], [0.045, 0.26], [0.09, 0.32], [0.2, 0.42], [0.27, 0.6], [0.3, 0.85], [0.27, 0.85], [0.23, 0.6], [0, 0.42]];
  add(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48), goldMat, 0, CUP.y, CUP.z);
  for (const s of [-1, 1]) {
    const handle = add(new T.TorusGeometry(0.16, 0.026, 12, 32, Math.PI * 1.15), goldMat, s * 0.27, CUP.y + 0.63, CUP.z);
    handle.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 0.45;
  }

  // Instanced helper for balloons and seats
  const place = new T.Object3D();
  const many = (geo, material, items, colors) => {
    const mesh = new T.InstancedMesh(geo, material, items.length);
    items.forEach(([x, y, z, turn = 0, size = 1], i) => {
      place.position.set(x, y, z);
      place.rotation.y = turn;
      place.scale.setScalar(size);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
      if (colors) mesh.setColorAt(i, colors[Math.floor(Math.random() * colors.length)]);
    });
    mesh.frustumCulled = false;
    scene.add(mesh);
  };

  // Balloon garland along the front of the stage
  const balloons = [];
  for (let a = -0.92; a <= 0.92; a += 0.021) {
    const out = STAGE.r + 0.1 + Math.random() * 0.4;
    balloons.push([Math.sin(a) * out, 0.3 + Math.random() * 0.62, Math.cos(a) * out + STAGE.z, 0, 0.75 + Math.random() * 0.5]);
  }
  many(new T.SphereGeometry(0.19, 18, 14).scale(1, 1.12, 1), mat(0xffffff, { roughness: 0.22 }), balloons,
    [0xc0121f, 0xc0121f, 0x8d0c18, 0x141114, 0x141114, 0xe0a030].map((c) => new T.Color(c)));

  // Seating: arcs around the stage, each row one step higher
  const ROWS = 13, FIRST = 9, GAP = 1.15, RISE = 0.28, SPREAD = 1.02;
  const seats = [];
  const riser = mat(0x6d6257, { side: T.DoubleSide });
  for (let r = 0; r < ROWS; r++) {
    const radius = FIRST + r * GAP;
    const y = r * RISE;
    if (r) {
      add(new T.CylinderGeometry(radius - 0.62, radius - 0.62, RISE, 72, 1, true, -1.35, 2.7), riser, 0, y - RISE / 2, -4);
      add(new T.RingGeometry(radius - 0.62, radius + GAP - 0.62, 72, 1, -Math.PI / 2 - 1.35, 2.7), carpet, 0, y, -4)
        .rotation.x = -Math.PI / 2;
    }
    const n = Math.floor((2 * SPREAD * radius) / 0.66);
    for (let i = 0; i <= n; i++) {
      const a = -SPREAD + (2 * SPREAD * i) / n;
      const x = Math.sin(a) * radius;
      if (Math.abs(x) < 1.35 || Math.abs(Math.abs(a) - 0.5) * radius < 0.62) continue; // aisles
      seats.push([x, y, Math.cos(a) * radius - 4, a]);
    }
  }
  const slab = (w, h, d, r) => {
    const s = new T.Shape();
    const x = w / 2;
    s.moveTo(-x, 0).lineTo(x, 0).lineTo(x, h - r);
    s.quadraticCurveTo(x, h, x - r, h).lineTo(-x + r, h);
    s.quadraticCurveTo(-x, h, -x, h - r);
    return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 });
  };
  const lean = (geo, z) => geo.rotateX(0.2).translate(0, 0.42, z);
  many(lean(slab(0.56, 0.68, 0.1, 0.13), 0.12), mat(0xa3152a), seats);                       // backrest
  many(lean(slab(0.5, 0.58, 0.05, 0.1), 0.22), mat(0x23262a), seats);                        // grey shell
  many(box(0.52, 0.13, 0.5).translate(0, 0.44, -0.12), mat(0x8c1022), seats);                // cushion
  many(box(0.07, 0.05, 0.46).translate(0.32, 0.66, -0.06), mat(0x35160f, { roughness: 0.35 }), seats); // armrest
  many(box(0.07, 0.62, 0.34).translate(0.32, 0.31, 0), black, seats);                        // side

  // Ceiling with its rings of downlights
  add(new T.PlaneGeometry(70, 60), mat(0x8d8078, { roughness: 1 }), 0, H, 10).rotation.x = Math.PI / 2;
  const bulbs = [];
  for (let r = 6; r < 24; r += 2.6)
    for (let a = -1.1; a <= 1.1; a += 2.5 / r) bulbs.push([Math.sin(a) * r, H - 0.02, Math.cos(a) * r - 4]);
  const bulbMat = new T.MeshBasicMaterial({ color: 0xffffff, fog: false });
  many(new T.CircleGeometry(0.13, 14).rotateX(Math.PI / 2), bulbMat, bulbs);

  // Light: the white house lights fade and the red show lights come up
  const houseDay = new T.Color(0xfff1e0), houseShow = new T.Color(0xff8a6c);
  const house = new T.HemisphereLight(0xfff1e0, 0x8a5a50, 1);
  scene.add(house);
  const spot = (color, x, y, z, tx, ty, tz, angle) => {
    const s = new T.SpotLight(color, 1, 0, angle, 0.9, 1.2);
    s.position.set(x, y, z);
    s.target.position.set(tx, ty, tz);
    scene.add(s, s.target);
    return s;
  };
  const front = spot(0xffd0a0, 0, 6.6, 6, 0, 0.8, -2.5, 0.72);
  const reds = [-1, 1].map((s) => spot(0xff2418, s * 5, 6.6, 4, s * 7, 2.6, -4, 0.75));

  // Camera positions. `fit` is the width and height, in metres around `look`,
  // that must stay clear of the text. `show` is how far the lights are down.
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const SHOTS = {
    opening: { eye: V(0, 5.6, 20), look: V(0, 3.4, -4.7), fit: [9, 9], show: 0 },
    wide: { eye: V(0, 2.9, 14), look: V(0, 3.45, -4.7), fit: [6, 6.3], show: 1 },
    trophy: { eye: V(0.9, 2.1, 4.5), look: V(0, 1.75, -1.5), fit: [1.9, 2.1], show: 1 },
    screen: { eye: V(0, 3.4, 5), look: V(0, 4.15, -4.7), fit: [4.9, 3.8], show: 1 },
    seats: { eye: V(0, 6.2, 20.5), look: V(0, 2.2, 6), fit: [7.6, 6.2], show: 0.25 },
  };
  const sections = [...document.querySelectorAll("[data-shot]")];
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);
  let views = [], opening = null, tops = [], size = { w: 1, h: 1 };
  let at = null, frame = 0;

  // Turn a shot into numbers for this screen: zoom, and where the subject sits
  function frameShot(shot, area) {
    const perPixel = Math.max(shot.fit[0] / (area.r - area.l), shot.fit[1] / (area.b - area.t));
    return {
      ...shot,
      zoom: Math.log((perPixel * size.h) / 2 / shot.eye.distanceTo(shot.look)),
      x: (area.l + area.r) / size.w - 1,
      y: 1 - (area.t + area.b) / size.h,
    };
  }
  function measure() {
    size = { w: canvas.clientWidth, h: canvas.clientHeight };
    if (!size.w || !size.h) return;
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    tops = sections.map((s) => s.offsetTop);
    const areas = sections.map((s) => {
      const panel = s.querySelector(".panel");
      const start = panel.offsetLeft, end = start + panel.offsetWidth;
      if (panel.offsetWidth > size.w * 0.7) return { l: size.w * 0.04, r: size.w * 0.96, t: 64, b: panel.offsetTop };
      const side = start > size.w - end ? { l: 0, r: start } : { l: end, r: size.w }; // Arabic is mirrored
      return { ...side, t: size.h * 0.08, b: size.h * 0.92 };
    });
    views = sections.map((s, i) => frameShot(SHOTS[s.dataset.shot], areas[i]));
    opening = frameShot(SHOTS.opening, areas[0]);
    wake();
  }

  const eye = V(0, 0, 0), look = V(0, 0, 0);
  function draw(a, b, k) {
    eye.lerpVectors(a.eye, b.eye, k);
    look.lerpVectors(a.look, b.look, k);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.exp(mix(a.zoom, b.zoom, k))));
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -mix(a.x, b.x, k);
    camera.projectionMatrix.elements[9] = -mix(a.y, b.y, k);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    const show = mix(a.show, b.show, k);
    house.color.lerpColors(houseDay, houseShow, show);
    house.intensity = mix(2.6, 0.6, show);
    bulbMat.color.setScalar(mix(1, 0.3, show));
    logoOnScreen.color.setScalar(mix(0.55, 1, show));
    front.intensity = mix(8, 34, show);
    for (const light of reds) light.intensity = mix(2, 17, show);
    for (const g of glows) g.opacity = mix(0.25, 0.7, show);
    renderer.render(scene, camera);
  }

  // Scroll position as a shot number: 1.5 is halfway between the second and third
  // sections. On arrival the count starts at -1, while the house lights go down.
  function scrolled() {
    let i = 0;
    while (i < tops.length - 2 && scrollY >= tops[i + 1]) i++;
    return i + clamp((scrollY - tops[i]) / (tops[i + 1] - tops[i]));
  }
  function tick() {
    frame = 0;
    if (!views.length) return;
    const goal = calm ? Math.round(scrolled()) : scrolled();
    if (at === null) at = goal || calm ? goal : -1;
    at = calm ? goal : at + (goal - at) * (at < -0.001 ? 0.03 : 0.14);
    if (Math.abs(goal - at) < 0.0005) at = goal;

    const i = Math.min(Math.max(0, Math.floor(at)), views.length - 2);
    const k = ease(clamp((at - i - 0.12) / 0.76)); // hold each shot for a moment
    if (at < 0) draw(opening, views[0], ease(at + 1));
    else draw(views[i], views[i + 1], k);

    if (at !== goal) wake(); // otherwise rest and save battery
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  measure();
  canvas.classList.add("ready");
  const sizes = new ResizeObserver(measure);
  sizes.observe(canvas);
  sections.forEach((s) => sizes.observe(s));
  addEventListener("scroll", wake, { passive: true });
  canvas.addEventListener("webglcontextlost", withoutHall);
}

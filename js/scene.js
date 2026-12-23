// =========================================================================
// 5. THREE.JS r128 SCENE, SKY, CLOUDS, STARS, WIND & WORLD BARRIER
// =========================================================================
const canvas = document.getElementById('game-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
  document.getElementById('error-banner').style.display = 'flex';
  throw new Error('WebGLRenderer failed to initialize');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc91e3a);
scene.fog = new THREE.FogExp2(0xc91e3a, 0.011);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 260);
camera.rotation.order = 'YXZ';
camera.up.set(0, 1, 0);
scene.add(camera);

const hemiLight = new THREE.HemisphereLight(0xffb3d9, 0x3b2845, 0.92);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xff66cc, 1.75);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 160;
sunLight.shadow.camera.left = -48; sunLight.shadow.camera.right = 48;
sunLight.shadow.camera.top = 48; sunLight.shadow.camera.bottom = -48;
scene.add(sunLight);
scene.add(sunLight.target);

const moonLight = new THREE.DirectionalLight(0x55ffff, 0.0);
scene.add(moonLight);
scene.add(moonLight.target);

const sunMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff44cc }));
scene.add(sunMesh);
const moonMesh = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), new THREE.MeshBasicMaterial({ color: 0x33ffff }));
scene.add(moonMesh);

// Shimmering yellow stars
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(280 * 3);
for (let i = 0; i < 280; i++) {
  const a = Math.random() * Math.PI * 2, e = 0.25 + Math.random() * 1.25, r = 150;
  starPos[i*3] = Math.cos(a) * Math.cos(e) * r;
  starPos[i*3+1] = Math.sin(e) * r + 12;
  starPos[i*3+2] = Math.sin(a) * Math.cos(e) * r;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffee55, size: 1.8, transparent: true, opacity: 0.9 }));
scene.add(stars);

// Clouds
const cloudGroup = new THREE.Group();
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffd1e6, transparent: true, opacity: 0.65 });
for (let i = 0; i < 22; i++) {
  const cm = new THREE.Mesh(new THREE.BoxGeometry(9 + Math.random()*12, 2.0, 6 + Math.random()*8), cloudMat);
  cm.position.set((Math.random()-0.5)*170, 52 + Math.random()*10, (Math.random()-0.5)*170);
  cm.userData.bx = cm.position.x; cm.userData.bz = cm.position.z;
  cloudGroup.add(cm);
}
scene.add(cloudGroup);

let cloudDrift = 0;
function wrapRange(v, span) { const h = span / 2; return ((v + h) % span + span) % span - h; }

// Wind streaks
const windStreaks = [];
const windMat = new THREE.MeshBasicMaterial({ color: 0xffeef7, transparent: true, opacity: 0.34 });
for (let i = 0; i < 14; i++) {
  const wm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), windMat);
  wm.position.set((Math.random()-0.5)*76, 20 + Math.random()*18, (Math.random()-0.5)*76);
  scene.add(wm); windStreaks.push(wm);
}

// Shimmering holographic World Barrier at the world edge (visible when approaching within 28 blocks)
const barrierMat = new THREE.MeshBasicMaterial({ color: 0xff55cc, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
const barrierWalls = [
  [0, 32, WORLD_MIN, 0], [0, 32, WORLD_MAX, 0], [WORLD_MIN, 32, 0, Math.PI/2], [WORLD_MAX, 32, 0, Math.PI/2]
].map(([x,y,z,ry]) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE, WORLD_HEIGHT), barrierMat);
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
});

const selectBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)),
  new THREE.LineBasicMaterial({ color: 0x111111 })
);
selectBox.visible = false; scene.add(selectBox);

const crackMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.018, 1.018, 1.018),
  new THREE.MeshBasicMaterial({ map: CRACK_TEX[0], transparent: true, depthWrite: false })
);
crackMesh.visible = false; scene.add(crackMesh);


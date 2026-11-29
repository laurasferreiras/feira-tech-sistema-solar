/* ==========================================================================
   FEIRA TECH UGB — Sistema Solar 3D hierárquico (Three.js)
   --------------------------------------------------------------------------
   Estrutura hierárquica:
       Sol (sunGroup)
         └── Terra (earth)  [posicionada a 18 unidades do Sol]
               └── Lua (moon) [posicionada a 3.3 unidades da Terra]
   As órbitas são obtidas rotacionando os GRUPOS pais, não movendo os filhos.
   ========================================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";


/* ==========================================================================
   1. SETUP BÁSICO — cena, câmera, renderer, controles
   ========================================================================== */
const container = document.querySelector("#scene-container");

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x030712, 0.008);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
camera.position.set(0, 27, 49);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 17;
controls.maxDistance = 95;
controls.maxPolarAngle = Math.PI * 0.88;
controls.target.set(0, 0, 0);


/* ==========================================================================
   2. ILUMINAÇÃO E ESTRELAS
   ========================================================================== */
scene.add(new THREE.AmbientLight(0x8294c4, 0.35));

// Luz pontual no centro (o Sol) — ilumina Terra e Lua
const sunLight = new THREE.PointLight(0xfff2cc, 2200, 200, 1.6);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

// Campo de estrelas
(function buildStars() {
  const positions = [];
  for (let i = 0; i < 1600; i++) {
    const r = 90 + Math.random() * 100;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x9ebdff, size: 0.45, transparent: true, opacity: 0.85,
  });
  scene.add(new THREE.Points(geo, mat));
})();


/* ==========================================================================
   3. NOISE GLSL — Simplex 3D (Ashima Arts / Stefan Gustavson, MIT)
   Usado dentro dos shaders para gerar texturas procedurais sem imagens.
   ========================================================================== */
const noiseGLSL = /* glsl */`
  vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 mod289(vec4 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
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
    vec4 p = permute( permute( permute(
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

    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float fbm(vec3 p){
    float v = 0.0;
    v += 0.5    * snoise(p);
    v += 0.25   * snoise(p * 2.05);
    v += 0.125  * snoise(p * 4.10);
    v += 0.0625 * snoise(p * 8.20);
    return v;
  }
`;


/* ==========================================================================
   4. VÉRTICE PADRÃO REUTILIZÁVEL
   Calcula normal, posição local e posição em world space para os shaders.
   ========================================================================== */
const commonVertexShader = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPos;

  void main(){
    vNormal   = normalize(normalMatrix * normal);
    vPosition = position;

    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;


/* ==========================================================================
   5. SOL — plasma procedural + corona + protuberâncias
   ========================================================================== */
const sunUniforms = {
  uTime:      { value: 0 },
  uIntensity: { value: 1.0 },
};

const sunFragmentShader = /* glsl */`
  uniform float uTime;
  uniform float uIntensity;

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPos;

  ${noiseGLSL}

  // FBM com 6 oitavas: plasma mais "denso" e detalhado
  float fbm6(vec3 p){
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 6; i++){
      v += a * snoise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main(){
    vec3 p = normalize(vPosition);
    float t = uTime * 0.22;

    // Três camadas de plasma animadas
    float n1 = fbm6(p * 4.0  + vec3(t * 1.7, 0.0,       t * 1.3));
    float n2 = fbm6(p * 9.0  - vec3(0.0,     t * 2.2,   t * 1.1));
    float n3 = fbm6(p * 18.0 + vec3(t * 3.0, t * 1.4,   0.0));

    // "plasma" nunca cai abaixo de 0.35 → não há buracos escuros
    float plasma = clamp(0.55 + n1 * 0.35 + n2 * 0.22 + n3 * 0.12, 0.35, 1.0);
    float hot    = pow(clamp(n2 * 0.5 + 0.5, 0.0, 1.0), 3.0);

    // Paleta solar quente contínua
    vec3 cDeep   = vec3(0.85, 0.22, 0.02);
    vec3 cOrange = vec3(1.00, 0.42, 0.05);
    vec3 cGold   = vec3(1.00, 0.68, 0.12);
    vec3 cYellow = vec3(1.00, 0.90, 0.38);
    vec3 cWhite  = vec3(1.00, 0.99, 0.92);

    vec3 col = mix(cDeep,   cOrange, smoothstep(0.35, 0.55, plasma));
    col      = mix(col,     cGold,   smoothstep(0.50, 0.75, plasma));
    col      = mix(col,     cYellow, smoothstep(0.70, 0.90, plasma));
    col      = mix(col,     cWhite,  hot * 0.85);

    // Granulação extra (só adiciona luminosidade)
    float grain = pow(clamp(n3 * 0.5 + 0.5, 0.0, 1.0), 2.0);
    col += vec3(1.0, 0.85, 0.45) * grain * 0.18;

    // Rim lighting quente para dar volume 3D
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = 1.0 - max(dot(vNormal, viewDir), 0.0);
    col += vec3(1.0, 0.65, 0.20) * pow(rim, 2.4) * 1.1;
    col += vec3(1.0, 0.95, 0.75) * pow(rim, 5.0) * 0.8;

    gl_FragColor = vec4(col * uIntensity, 1.0);
  }
`;

// Grupo do Sol (contém esfera, corona, halo e protuberâncias)
const sunGroup = new THREE.Group();

const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(4.1, 96, 64),
  new THREE.ShaderMaterial({
    uniforms: sunUniforms,
    vertexShader: commonVertexShader,
    fragmentShader: sunFragmentShader,
  })
);
sunGroup.add(sunMesh);

// --- Corona solar (brilho aditivo nas bordas) ---
const coronaUniforms = { uTime: { value: 0 } };

const corona = new THREE.Mesh(
  new THREE.SphereGeometry(6.4, 64, 48),
  new THREE.ShaderMaterial({
    uniforms: coronaUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */`
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main(){
        vNormal  = normalize(normalMatrix * normal);
        vViewPos = (modelViewMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      ${noiseGLSL}

      void main(){
        float rim = 1.0 - abs(dot(vNormal, normalize(-vViewPos)));
        float n   = fbm(normalize(vNormal) * 3.5 + vec3(0.0, uTime*0.4, uTime*0.3));
        float glow = pow(rim, 1.6) * (0.85 + n * 0.35);

        vec3 col = mix(vec3(1.0, 0.55, 0.10), vec3(1.0, 0.92, 0.55), glow);
        gl_FragColor = vec4(col * glow * 2.2, glow * 1.0);
      }
    `,
  })
);
sunGroup.add(corona);

// --- Halo externo suave (o botão HIERARQUIA altera a opacidade) ---
const sunGlow = new THREE.Mesh(
  new THREE.SphereGeometry(9.5, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffb51b,
    transparent: true,
    opacity: 0.12,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
sunGroup.add(sunGlow);

// --- Protuberâncias (partículas pulsantes ao redor do Sol) ---
(function buildProminences() {
  const COUNT = 320;
  const positions = new Float32Array(COUNT * 3);
  const seeds     = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi   = Math.acos(2 * Math.random() - 1);
    const r     = 4.4 + Math.random() * 1.6;

    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    seeds[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSeed",    new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed;
      uniform float uTime;
      varying float vAlpha;

      void main(){
        vec3 p = position;
        float pulse = 0.5 + 0.5 * sin(uTime * 2.0 + aSeed);
        p *= 1.0 + 0.12 * pulse;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (8.0 + pulse * 10.0) * (300.0 / -mv.z);
        vAlpha = 0.35 + 0.65 * pulse;

        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      varying float vAlpha;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d);
        vec3 col = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.95, 0.6), 1.0 - d * 2.0);
        gl_FragColor = vec4(col, a * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.userData.material = mat;
  sunGroup.userData.prominences = points;
  sunGroup.add(points);
})();

scene.add(sunGroup);


/* ==========================================================================
   6. TERRA — continentes, oceanos, nuvens, atmosfera
   Estrutura: earthOrbit (gira) → earth (posição fixa) → Terra + nuvens + atmosfera
   ========================================================================== */
const earthOrbit = new THREE.Group();  // Este grupo gira para orbitar
scene.add(earthOrbit);

const earth = new THREE.Group();       // Este grupo fica parado; apenas translada
earth.position.set(18, 0, 0);
earthOrbit.add(earth);

// --- Shader da superfície da Terra ---
const earthUniforms = { uTime: { value: 0 } };

const earthFragmentShader = /* glsl */`
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPos;

  ${noiseGLSL}

  void main(){
    vec3 p = normalize(vPosition);
    vec3 q = p * 2.2 + vec3(4.1, 2.7, 9.3);   // desloca o "mapa"

    // Continentes
    float continent = fbm(q);
    float detail    = fbm(q * 3.5) * 0.35;
    float land      = continent + detail;
    float landMask  = smoothstep(0.02, 0.18, land);

    // Oceanos (3 tons)
    vec3 deepOcean = vec3(0.02, 0.08, 0.28);
    vec3 midOcean  = vec3(0.04, 0.20, 0.55);
    vec3 shallow   = vec3(0.10, 0.45, 0.75);
    float oceanMix = smoothstep(-0.4, 0.05, land);
    vec3 oceanCol  = mix(deepOcean, midOcean, oceanMix);
    oceanCol       = mix(oceanCol, shallow, smoothstep(0.0, 0.08, land) * 0.7);

    // Continentes (praia → floresta → deserto → montanha → neve)
    float elev      = smoothstep(0.18, 0.65, land);
    vec3 beach      = vec3(0.78, 0.72, 0.45);
    vec3 forest     = vec3(0.10, 0.42, 0.15);
    vec3 mountain   = vec3(0.45, 0.38, 0.30);
    vec3 snow       = vec3(0.92, 0.95, 0.98);
    vec3 desert     = vec3(0.82, 0.62, 0.28);
    float desertMix = smoothstep(0.35, 0.75, fbm(q * 1.3 + vec3(10.0)));

    vec3 landCol = mix(beach,    forest,   smoothstep(0.0, 0.3, elev));
    landCol      = mix(landCol,  desert,   desertMix * 0.55);
    landCol      = mix(landCol,  mountain, smoothstep(0.55, 0.85, elev));
    landCol      = mix(landCol,  snow,     smoothstep(0.88, 1.0, elev));

    // Calotas polares
    float ice = smoothstep(0.78, 0.95, abs(p.y) + fbm(p * 3.0) * 0.05);

    vec3 col = mix(oceanCol, landCol, landMask);
    col      = mix(col, vec3(0.95, 0.97, 1.0), ice);

    // Iluminação (Sol na origem)
    vec3 lightDir = normalize(-vWorldPos);
    vec3 N        = normalize(vNormal);
    float diff    = max(dot(N, lightDir), 0.0);
    float night   = pow(1.0 - diff, 1.5);

    col = col * (0.15 + diff * 1.1) + vec3(0.02, 0.04, 0.10) * night;

    // Brilho especular nos oceanos
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(lightDir + viewDir);
    float spec = pow(max(dot(N, H), 0.0), 40.0) * (1.0 - landMask) * diff;
    col += vec3(0.6, 0.8, 1.0) * spec * 0.6;

    // Borda atmosférica
    float rim = 1.0 - max(dot(N, viewDir), 0.0);
    col += vec3(0.15, 0.45, 0.85) * pow(rim, 3.5) * 0.9;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const earthMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.55, 96, 64),
  new THREE.ShaderMaterial({
    uniforms: earthUniforms,
    vertexShader: commonVertexShader,
    fragmentShader: earthFragmentShader,
  })
);
earth.add(earthMesh);

// --- Nuvens (camada independente com rotação mais lenta) ---
const cloudUniforms = { uTime: { value: 0 } };

const clouds = new THREE.Mesh(
  new THREE.SphereGeometry(1.585, 64, 48),
  new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main(){
        vNormal   = normalize(normalMatrix * normal);
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vPosition;

      ${noiseGLSL}

      void main(){
        vec3 p = normalize(vPosition);
        float t = uTime * 0.02;
        vec3 q = p * 3.0 + vec3(t, 0.0, t * 0.5);

        float c1 = fbm(q);
        float c2 = fbm(q * 2.5 + vec3(0.0, t * 2.0, 0.0));

        float mask = smoothstep(0.05, 0.55, c1 + c2 * 0.4);

        // Menos nuvens nos polos
        mask *= smoothstep(0.9, 0.5, abs(p.y));

        vec3 col = mix(vec3(0.85, 0.9, 1.0), vec3(1.0), mask);
        gl_FragColor = vec4(col, mask * 0.75);
      }
    `,
  })
);
earth.add(clouds);

// --- Atmosfera externa (borda azul brilhante) ---
const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.78, 64, 48),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */`
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main(){
        vNormal  = normalize(normalMatrix * normal);
        vViewPos = (modelViewMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main(){
        float rim  = 1.0 - abs(dot(vNormal, normalize(-vViewPos)));
        float glow = pow(rim, 3.0);
        gl_FragColor = vec4(vec3(0.25, 0.6, 1.0) * glow * 1.4, glow * 0.8);
      }
    `,
  })
);
earth.add(atmosphere);


/* ==========================================================================
   7. LUA — crateras e relevo procedural
   Estrutura: moonOrbit (gira) → moon (posição fixa)
   ========================================================================== */
const moonUniforms = { uTime: { value: 0 } };

const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.58, 64, 48),
  new THREE.ShaderMaterial({
    uniforms: moonUniforms,
    vertexShader: commonVertexShader,
    fragmentShader: /* glsl */`
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec3 vWorldPos;

      ${noiseGLSL}

      void main(){
        vec3 p = normalize(vPosition);
        vec3 N = normalize(vNormal);
        vec3 q = p * 3.0;

        // Base cinza com "mares" mais escuros
        float base  = fbm(q) * 0.5 + 0.5;
        float maria = smoothstep(0.55, 0.85, fbm(q * 0.6 + 20.0));

        vec3 lightGray = vec3(0.78, 0.78, 0.80);
        vec3 darkGray  = vec3(0.42, 0.42, 0.46);

        vec3 col = mix(darkGray, lightGray, base);
        col = mix(col, darkGray * 0.75, maria * 0.6);

        // Crateras (3 anéis de noise em alta frequência)
        float crater = 0.0;
        for (int i = 0; i < 3; i++){
          float fi = float(i);
          vec3 cq = p * (8.0 + fi * 4.0) + vec3(fi * 13.0);
          float n = snoise(cq);
          crater += smoothstep(0.55, 0.85, abs(n)) * (0.4 - fi * 0.08);
        }
        col = mix(col, col * 0.55, crater);

        // Rugosidade fina
        float rn = fbm(p * 20.0);
        col *= 0.85 + 0.3 * (rn * 0.5 + 0.5);

        // Iluminação
        vec3 lightDir = normalize(-vWorldPos);
        float diff    = max(dot(N, lightDir), 0.0);
        col = col * (0.1 + diff * 1.05);

        // Borda suave
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float rim = 1.0 - max(dot(N, viewDir), 0.0);
        col += vec3(0.6, 0.65, 0.8) * pow(rim, 4.0) * 0.4;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
);

const moonOrbit = new THREE.Group();
earth.add(moonOrbit);

const moon = moonMesh;
moon.position.set(3.3, 0, 0);
moonOrbit.add(moon);


/* ==========================================================================
   8. ÓRBITAS (linhas tracejadas)
   A órbita da Terra fica na cena; a da Lua fica DENTRO do grupo da Terra,
   para acompanhar a hierarquia e não ficar "parada no espaço".
   ========================================================================== */
function makeOrbitLine(radius, color, opacity = 0.45) {
  const points = [];
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.LineLoop(
    geo,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

const earthPath = makeOrbitLine(18, 0x00eaff, 0.45);
scene.add(earthPath);

// ⚠️ Órbita da Lua é FILHA da Terra → herda a hierarquia
const moonPath = makeOrbitLine(3.3, 0xff2bd6, 0.70);
earth.add(moonPath);


/* ==========================================================================
   9. ESTADO DA SIMULAÇÃO E TEXTOS INFORMATIVOS
   ========================================================================== */
const raycaster = new THREE.Raycaster();
const pointer   = new THREE.Vector2();

let selected    = "sun";
let running     = true;
let speed       = 1;
let showOrbits  = true;
let hierarchyOn = false;
let simTime     = 0;    // tempo acumulado para uniformes dos shaders

const info = {
  sun:   ["SOL",   "O Sol é o objeto principal. A Terra está organizada como filha dele na hierarquia."],
  earth: ["TERRA", "A Terra está dentro do grupo de órbita do Sol. Ao girar esse grupo, ela se desloca ao redor do Sol."],
  moon:  ["LUA",   "A Lua está dentro do grupo da Terra. Ela acompanha o movimento da Terra e também orbita ao seu redor."],
};

function selectObject(name) {
  selected = name;

  // Atualiza botões da árvore
  document.querySelectorAll(".tree-node").forEach(b => {
    b.classList.toggle("active", b.dataset.target === name);
  });

  // Cartão informativo
  document.querySelector("#infoName").textContent = info[name][0];
  document.querySelector("#infoText").textContent = info[name][1];

  // Rodapé (leitura)
  document.querySelector("#transformReadout").textContent =
    name === "sun"   ? "REFERÊNCIA / OBJETO PAI" :
    name === "earth" ? "TRANSLAÇÃO + ROTAÇÃO"   :
                       "TRANSFORMAÇÃO HERDADA";

  document.querySelector("#relationReadout").textContent =
    name === "sun"   ? "SOL → TERRA → LUA" :
    name === "earth" ? "SOL → [TERRA] → LUA" :
                       "SOL → TERRA → [LUA]";
}


/* ==========================================================================
   10. EVENTOS DE INTERFACE
   ========================================================================== */
document.querySelectorAll(".tree-node").forEach(button => {
  button.addEventListener("click", () => selectObject(button.dataset.target));
});

// Slider de velocidade
document.querySelector("#speed").addEventListener("input", e => {
  speed = Number(e.target.value);
  document.querySelector("#speedValue").textContent = `${speed.toFixed(1)}x`;
});

// Pausa / continuar
document.querySelector("#pauseBtn").addEventListener("click", e => {
  running = !running;
  e.currentTarget.textContent = running ? "Ⅱ PAUSAR" : "▶ CONTINUAR";
});

// Órbitas
document.querySelector("#orbitsBtn").addEventListener("click", e => {
  showOrbits = !showOrbits;
  earthPath.visible = moonPath.visible = showOrbits;
  e.currentTarget.textContent = showOrbits ? "◌ ÓRBITAS: ON" : "◌ ÓRBITAS: OFF";
});

// Destaque da hierarquia
document.querySelector("#hierarchyBtn").addEventListener("click", e => {
  hierarchyOn = !hierarchyOn;
  e.currentTarget.classList.toggle("magenta", hierarchyOn);

  sunGlow.material.opacity    = hierarchyOn ? 0.20 : 0.12;
  sunUniforms.uIntensity.value = hierarchyOn ? 1.25 : 1.0;

  document.querySelector("#infoText").textContent = hierarchyOn
    ? "Hierarquia destacada: a Lua é filha da Terra, e a Terra é filha do Sol. As transformações dos pais afetam os filhos."
    : info[selected][1];
});

// Reiniciar
document.querySelector("#resetBtn").addEventListener("click", () => {
  camera.position.set(0, 27, 49);
  controls.target.set(0, 0, 0);
  controls.update();
  earthOrbit.rotation.set(0, 0, 0);
  moonOrbit.rotation.set(0, 0, 0);
  simTime = 0;
  selectObject("sun");
});


/* ==========================================================================
   11. SELEÇÃO POR CLIQUE (raycasting)
   ========================================================================== */
renderer.domElement.addEventListener("click", event => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x =  ((event.clientX - rect.left) / rect.width)  * 2 - 1;
  pointer.y = -((event.clientY - rect.top)  / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([sunMesh, earthMesh, moon], true);
  if (!hits.length) return;

  const obj = hits[0].object;
  if (obj === sunMesh   || obj.parent === sunGroup) selectObject("sun");
  else if (obj === earthMesh || obj.parent === earth) selectObject("earth");
  else selectObject("moon");
});


/* ==========================================================================
   12. REDIMENSIONAMENTO
   ========================================================================== */
function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener("resize", resize);
resize();


/* ==========================================================================
   13. LOOP DE ANIMAÇÃO
   ========================================================================== */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (running) {
    simTime += delta * speed;

    // Movimento hierárquico: Sol → Terra → Lua
    earthOrbit.rotation.y += delta * speed * 0.24;
    moonOrbit.rotation.y  += delta * speed * 1.35;

    // Rotações próprias
    sunMesh.rotation.y   += delta * speed * 0.06;
    earthMesh.rotation.y += delta * speed * 0.35;
    clouds.rotation.y    += delta * speed * 0.12;  // nuvens mais lentas
    moon.rotation.y      += delta * speed * 0.10;
  }

  // Atualiza uniformes de tempo dos shaders
  sunUniforms.uTime.value    = simTime;
  coronaUniforms.uTime.value = simTime;
  if (sunGroup.userData.prominences) {
    sunGroup.userData.prominences.material.uniforms.uTime.value = simTime;
  }
  earthUniforms.uTime.value  = simTime;
  cloudUniforms.uTime.value  = simTime;
  moonUniforms.uTime.value   = simTime;

  controls.update();
  renderer.render(scene, camera);
}

animate();
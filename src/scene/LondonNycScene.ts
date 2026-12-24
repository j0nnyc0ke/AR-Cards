import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildLandmarks } from './models/landmarks';
import { buildBiplane } from './models/biplane';
import { buildSkyAndTitle } from './models/skyAndTitle';
import {
  createSnowflakeTexture,
  createSoftGlowTexture,
  createWaterBumpTexture,
} from './textures';

export type LightingMood = 'twilight' | 'starry' | 'morning';
export type CameraPreset = 'hero' | 'cockpit' | 'london' | 'liberty' | 'orbit';

interface FireworkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
}

const MOOD_CONFIGS: Record<
  LightingMood,
  {
    top: number;
    mid: number;
    horizon: number;
    bottom: number;
    fog: number;
    fogDensity: number;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    oceanColor: number;
    starOpacity: number;
    exposure: number;
  }
> = {
  twilight: {
    top: 0x112047,
    mid: 0x2d447b,
    horizon: 0xe6956c,
    bottom: 0x142544,
    fog: 0x2a3966,
    fogDensity: 0.011,
    keyColor: 0xffd09c,
    keyIntensity: 2.35,
    hemiSky: 0x7ba6e8,
    hemiGround: 0x2b2d47,
    hemiIntensity: 1.05,
    rimColor: 0x7bc2ff,
    rimIntensity: 0.95,
    oceanColor: 0x153459,
    starOpacity: 0.85,
    exposure: 1.12,
  },
  starry: {
    top: 0x050b1d,
    mid: 0x101e40,
    horizon: 0x21365e,
    bottom: 0x070f21,
    fog: 0x101c38,
    fogDensity: 0.012,
    keyColor: 0xbcd4ff,
    keyIntensity: 1.45,
    hemiSky: 0x567ec2,
    hemiGround: 0x151e33,
    hemiIntensity: 0.85,
    rimColor: 0xffcf82,
    rimIntensity: 1.15,
    oceanColor: 0x0b1f3b,
    starOpacity: 1.0,
    exposure: 1.08,
  },
  morning: {
    top: 0x2e78c7,
    mid: 0x6eaee8,
    horizon: 0xf4e3cc,
    bottom: 0x4580b5,
    fog: 0xaad0ee,
    fogDensity: 0.0085,
    keyColor: 0xfff3d6,
    keyIntensity: 2.8,
    hemiSky: 0xbfe2ff,
    hemiGround: 0x6f8fa8,
    hemiIntensity: 1.25,
    rimColor: 0xffffff,
    rimIntensity: 0.65,
    oceanColor: 0x2773a6,
    starOpacity: 0.15,
    exposure: 1.1,
  },
};

const CAMERA_PRESETS: Record<
  Exclude<CameraPreset, 'orbit'>,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [0.4, 7.6, 26.8], target: [0.2, 5.8, -1.6] },
  cockpit: { pos: [2.8, 6.2, 9.6], target: [-0.8, 4.9, 1.4] },
  london: { pos: [-11.5, 6.2, 11.4], target: [-8.6, 4.8, -2.0] },
  liberty: { pos: [12.4, 6.6, 10.6], target: [9.0, 5.6, -0.5] },
};

// Reusable math helpers outside render loop (zero GC)
const _tmpColor = new THREE.Color();

export class LondonNycScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private clock = new THREE.Clock();
  private disposed = false;

  private skyDome: THREE.Mesh;
  private oceanMesh: THREE.Mesh;
  private oceanMat: THREE.MeshPhysicalMaterial;
  private waterBumpTex: THREE.CanvasTexture;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private landmarks: ReturnType<typeof buildLandmarks>;
  private biplane: ReturnType<typeof buildBiplane>;
  private skyAndTitle: ReturnType<typeof buildSkyAndTitle>;

  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private snowSpeeds: Float32Array;

  private fireworkMax = 360;
  private fireworkParticles: FireworkParticle[] = [];
  private fireworkGeo: THREE.BufferGeometry;
  private fireworkPosArr: Float32Array;
  private fireworkColArr: Float32Array;
  private fireworkPoints: THREE.Points;
  private nextAutoFirework = 3.5;

  private mood: LightingMood = 'twilight';
  private cameraPreset: CameraPreset = 'hero';
  private transitionTargetPos = new THREE.Vector3(...CAMERA_PRESETS.hero.pos);
  private transitionTargetLook = new THREE.Vector3(...CAMERA_PRESETS.hero.target);
  private cameraTransitionActive = false;
  private arMode = false;

  private trailCount = 108;
  private trailCursor = 0;
  private trailSpawnTimer = 0;
  private trailPositions: Float32Array;
  private trailColors: Float32Array;
  private trailVelocities: Float32Array;
  private trailLives: Float32Array;
  private trailMaxLives: Float32Array;
  private trailGeo: THREE.BufferGeometry;
  private trailPoints: THREE.Points;
  private trailTailOffset = new THREE.Vector3(-2.15, 0.05, 0);
  private trailWorldPos = new THREE.Vector3();

  private cheerTimer = 0; // > 0 triggers playful barrel-roll hop & excited wave!
  private blinkTimer = 2.6;
  private blinkState = 0;

  constructor(container: HTMLElement, onContextLost?: (lost: boolean) => void) {
    this.container = container;

    // Software WebGL guard (same scene content; adjusts rendering cost only)
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = MOOD_CONFIGS.twilight.exposure;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      onContextLost?.(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      onContextLost?.(false);
    });

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(MOOD_CONFIGS.twilight.fog, MOOD_CONFIGS.twilight.fogDensity);
    this.scene.fog = this.fog;

    // Studio environment reflection (RoomEnvironment via PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 220);
    this.camera.position.set(...CAMERA_PRESETS.hero.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.hero.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 48;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minPolarAngle = 0.14;
    this.controls.update();

    // Cancel camera preset transitions immediately when user interacts
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      if (this.cameraPreset === 'orbit') {
        this.cameraPreset = 'hero';
      }
    });

    // Balanced 3-point Pixar lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      MOOD_CONFIGS.twilight.hemiSky,
      MOOD_CONFIGS.twilight.hemiGround,
      MOOD_CONFIGS.twilight.hemiIntensity
    );
    this.hemiLight.position.set(0, 30, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(
      MOOD_CONFIGS.twilight.keyColor,
      MOOD_CONFIGS.twilight.keyIntensity
    );
    this.keyLight.position.set(-14, 20, 16);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 18;
    this.keyLight.shadow.camera.bottom = -12;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 55;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(
      MOOD_CONFIGS.twilight.rimColor,
      MOOD_CONFIGS.twilight.rimIntensity
    );
    this.rimLight.position.set(16, 12, -18);
    this.scene.add(this.rimLight);

    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Sky dome + Floating title/ribbon + Fluffy "50" + Flight arc + Clouds + Stars
    this.skyAndTitle = buildSkyAndTitle(anisotropy);
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 32, 20),
      this.skyAndTitle.skyMaterial
    );
    this.scene.add(this.skyDome);
    this.scene.add(this.skyAndTitle.sparklePoints);
    this.scene.add(this.skyAndTitle.cloudFifty);
    this.scene.add(this.skyAndTitle.titleGroup);
    this.scene.add(this.skyAndTitle.flightPathGroup);
    this.skyAndTitle.horizonClouds.forEach((c) => this.scene.add(c));

    // Shimmering Atlantic Ocean stretching beyond the horizon
    this.waterBumpTex = createWaterBumpTexture();
    this.oceanMat = new THREE.MeshPhysicalMaterial({
      color: MOOD_CONFIGS.twilight.oceanColor,
      roughness: 0.22,
      metalness: 0.35,
      bumpMap: this.waterBumpTex,
      bumpScale: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    });
    this.oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 140, 1, 1),
      this.oceanMat
    );
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.y = 0;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Subtle soft glowing reflection pools on the ocean beneath London & Statue of Liberty
    const glowTex = createSoftGlowTexture();
    const reflectionMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const londonReflect = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), reflectionMat);
    londonReflect.rotation.x = -Math.PI / 2;
    londonReflect.position.set(-9.5, 0.04, 1.5);
    this.scene.add(londonReflect);

    const nycReflect = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), reflectionMat);
    nycReflect.rotation.x = -Math.PI / 2;
    nycReflect.position.set(10.0, 0.04, 1.6);
    this.scene.add(nycReflect);

    // Landmarks (London left, NYC right)
    this.landmarks = buildLandmarks(anisotropy);
    this.scene.add(this.landmarks.londonGroup);
    this.scene.add(this.landmarks.nycGroup);

    // Hero Vintage Biplane with Two Pixar Bunny Aviators
    this.biplane = buildBiplane(anisotropy);
    this.biplane.root.position.set(-1.3, 4.7, 2.2);
    this.biplane.root.rotation.set(0.08, -0.32, 0.12);
    this.scene.add(this.biplane.root);

    // Falling Sparkling 3D Snowflakes
    const snowCount = 260;
    this.snowPositions = new Float32Array(snowCount * 3);
    this.snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.snowPositions[i * 3 + 1] = Math.random() * 22;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
      this.snowSpeeds[i] = 0.65 + Math.random() * 1.1;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    this.snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({
        size: 0.48,
        map: createSnowflakeTexture(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.scene.add(this.snowPoints);

    // Fireworks Particle System above New York Harbor
    this.fireworkPosArr = new Float32Array(this.fireworkMax * 3);
    this.fireworkColArr = new Float32Array(this.fireworkMax * 3);
    for (let i = 0; i < this.fireworkMax; i++) {
      this.fireworkPosArr[i * 3 + 1] = -999; // hidden until spawned
    }
    this.fireworkGeo = new THREE.BufferGeometry();
    this.fireworkGeo.setAttribute('position', new THREE.BufferAttribute(this.fireworkPosArr, 3));
    this.fireworkGeo.setAttribute('color', new THREE.BufferAttribute(this.fireworkColArr, 3));
    this.fireworkPoints = new THREE.Points(
      this.fireworkGeo,
      new THREE.PointsMaterial({
        size: 0.65,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.fireworkPoints.frustumCulled = false;
    this.scene.add(this.fireworkPoints);

    // Live glowing stardust tail trail emitted behind the biplane
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailColors = new Float32Array(this.trailCount * 3);
    this.trailVelocities = new Float32Array(this.trailCount * 3);
    this.trailLives = new Float32Array(this.trailCount);
    this.trailMaxLives = new Float32Array(this.trailCount);
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 1] = -999;
      this.trailLives[i] = 999;
      this.trailMaxLives[i] = 1;
    }
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailGeo.setAttribute('color', new THREE.BufferAttribute(this.trailColors, 3));
    this.trailPoints = new THREE.Points(
      this.trailGeo,
      new THREE.PointsMaterial({
        size: 0.42,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Kick off gentle opening firework after 1.5s
    this.nextAutoFirework = 2.0;
    this.tick();
  }

  private resizeObserver: ResizeObserver;

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public setLightingMood(mood: LightingMood) {
    this.mood = mood;
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
    if (preset === 'orbit') {
      this.cameraTransitionActive = false;
      return;
    }
    const cfg = CAMERA_PRESETS[preset];
    this.transitionTargetPos.set(...cfg.pos);
    this.transitionTargetLook.set(...cfg.target);
    this.cameraTransitionActive = true;
  }

  public setArMode(enabled: boolean) {
    this.arMode = enabled;
    this.skyDome.visible = !enabled;
    this.oceanMesh.visible = !enabled;
    this.scene.fog = enabled ? null : this.fog;
    this.skyAndTitle.sparklePoints.visible = !enabled;
    this.renderer.setClearColor(0x000000, enabled ? 0 : 1);
  }

  public triggerCheerAndFireworks() {
    this.cheerTimer = 1.6;
    this.spawnFireworkBurst(new THREE.Vector3(9.6, 11.2, -3.5), 0xffd252);
    this.spawnFireworkBurst(new THREE.Vector3(6.2, 12.6, -4.5), 0xff546a);
    this.spawnFireworkBurst(new THREE.Vector3(-4.0, 12.2, -4.2), 0x6ce89c);
  }

  public spawnFireworkBurst(origin?: THREE.Vector3, hexColor?: number) {
    const palette = [0xffd86b, 0xff5b70, 0x52e596, 0x7fd4ff, 0xfff0be];
    const center =
      origin ??
      new THREE.Vector3(
        (Math.random() - 0.15) * 14,
        10.5 + Math.random() * 4.2,
        -3.8 - Math.random() * 4
      );
    const baseColor = new THREE.Color(
      hexColor ?? palette[Math.floor(Math.random() * palette.length)]
    );
    const count = 48;
    for (let i = 0; i < count; i++) {
      if (this.fireworkParticles.length >= this.fireworkMax) {
        this.fireworkParticles.shift();
      }
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 2.4 + Math.random() * 3.6;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.1,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      this.fireworkParticles.push({
        pos: center.clone(),
        vel,
        color: baseColor.clone().offsetHSL(Math.random() * 0.06 - 0.03, 0, Math.random() * 0.15),
        life: 0,
        maxLife: 1.45 + Math.random() * 0.8,
      });
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsedTime();

    // 1. Smoothly interpolate lighting mood colors
    const targetMood = MOOD_CONFIGS[this.mood];
    const k = 1 - Math.exp(-3.2 * dt);
    this.skyAndTitle.skyMaterial.uniforms.uTopColor.value.lerp(_tmpColor.setHex(targetMood.top), k);
    this.skyAndTitle.skyMaterial.uniforms.uMidColor.value.lerp(_tmpColor.setHex(targetMood.mid), k);
    this.skyAndTitle.skyMaterial.uniforms.uHorizonColor.value.lerp(_tmpColor.setHex(targetMood.horizon), k);
    this.skyAndTitle.skyMaterial.uniforms.uBottomColor.value.lerp(_tmpColor.setHex(targetMood.bottom), k);
    this.fog.color.lerp(_tmpColor.setHex(targetMood.fog), k);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetMood.fogDensity, 3.0, dt);
    this.keyLight.color.lerp(_tmpColor.setHex(targetMood.keyColor), k);
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetMood.keyIntensity, 3.0, dt);
    this.hemiLight.color.lerp(_tmpColor.setHex(targetMood.hemiSky), k);
    this.hemiLight.groundColor.lerp(_tmpColor.setHex(targetMood.hemiGround), k);
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, targetMood.hemiIntensity, 3.0, dt);
    this.rimLight.color.lerp(_tmpColor.setHex(targetMood.rimColor), k);
    this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, targetMood.rimIntensity, 3.0, dt);
    this.oceanMat.color.lerp(_tmpColor.setHex(targetMood.oceanColor), k);
    (this.skyAndTitle.sparklePoints.material as THREE.PointsMaterial).opacity = THREE.MathUtils.damp(
      (this.skyAndTitle.sparklePoints.material as THREE.PointsMaterial).opacity,
      targetMood.starOpacity,
      3.0,
      dt
    );
    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      targetMood.exposure,
      3.0,
      dt
    );

    // 2. Camera preset smooth damping / auto-orbit
    if (this.cameraPreset === 'orbit') {
      const ang = t * 0.22;
      this.camera.position.x = Math.sin(ang) * 24;
      this.camera.position.z = Math.cos(ang) * 23 + 1;
      this.camera.position.y = 7.4 + Math.sin(t * 0.45) * 1.4;
      this.controls.target.set(0.2, 5.6, -1.6);
    } else if (this.cameraTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.transitionTargetPos.x, 4.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.transitionTargetPos.y, 4.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.transitionTargetPos.z, 4.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.transitionTargetLook.x, 4.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.transitionTargetLook.y, 4.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.transitionTargetLook.z, 4.5, dt);

      if (
        this.camera.position.distanceTo(this.transitionTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.transitionTargetLook) < 0.08
      ) {
        this.cameraTransitionActive = false;
      }
    }
    this.controls.update();

    // 3. Animate ocean water ripples
    this.waterBumpTex.offset.x = (t * 0.032) % 1;
    this.waterBumpTex.offset.y = Math.sin(t * 0.25) * 0.08;

    // 4. Animate Hero Biplane + Joyful Bunny Aviators!
    const bp = this.biplane;
    bp.propeller.rotation.x += dt * 36;
    bp.propBlur.rotation.z = t * 8;

    let extraRoll = 0;
    let extraHop = 0;
    let waveSpeed = 5.5;
    if (this.cheerTimer > 0) {
      this.cheerTimer = Math.max(0, this.cheerTimer - dt);
      const p = 1 - this.cheerTimer / 1.6;
      const eased = p * p * (3 - 2 * p);
      extraRoll = eased * Math.PI * 2;
      extraHop = Math.sin(p * Math.PI) * 1.45;
      waveSpeed = 14;
    }

    bp.root.position.x = -1.25 + Math.sin(t * 0.65) * 1.45;
    bp.root.position.y = 4.65 + Math.sin(t * 1.4) * 0.42 + extraHop;
    bp.root.position.z = 2.15 + Math.cos(t * 0.55) * 0.85;
    bp.root.rotation.y = -0.28 + Math.cos(t * 0.65) * 0.14;
    bp.root.rotation.z = 0.09 + Math.sin(t * 1.1) * 0.07;
    bp.root.rotation.x = Math.sin(t * 0.9) * 0.09 + extraRoll;

    // Fluttering bunny ears in the slipstream
    bp.pilotEarL.rotation.z = 0.18 + Math.sin(t * 11) * 0.09;
    bp.pilotEarR.rotation.z = 0.22 + Math.cos(t * 11.8) * 0.09;
    bp.coPilotEarL.rotation.z = 0.14 + Math.sin(t * 10.6 + 1) * 0.1;
    bp.coPilotEarR.rotation.z = 0.2 + Math.cos(t * 12.1 + 1) * 0.1;

    // Expressive gentle head bobs
    bp.pilotHead.rotation.y = Math.sin(t * 0.9) * 0.14;
    bp.coPilotHead.rotation.y = Math.sin(t * 1.2 + 0.8) * 0.26;
    bp.coPilotHead.rotation.x = Math.sin(t * 2.1) * 0.06;

    // Back bunny waving enthusiastically at the viewer!
    bp.coPilotWaveArm.rotation.z = Math.sin(t * waveSpeed) * 0.42 - 0.12;
    bp.coPilotWaveArm.rotation.x = Math.cos(t * waveSpeed * 0.5) * 0.16;

    // Animated knit scarf waving chains
    bp.pilotScarfSegments.forEach((seg, i) => {
      seg.rotation.y = Math.sin(t * 12 - i * 0.9) * (0.14 + i * 0.04);
      seg.rotation.z = Math.cos(t * 10 - i * 0.7) * (0.12 + i * 0.03);
    });
    bp.coPilotScarfSegments.forEach((seg, i) => {
      seg.rotation.y = Math.sin(t * 13 - i * 0.85 + 1.2) * (0.15 + i * 0.04);
      seg.rotation.z = Math.cos(t * 11 - i * 0.65 + 1.2) * (0.14 + i * 0.03);
    });

    // Periodic Pixar bunny eye blinks (and cheeky co-pilot wink!)
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkState = 1;
      this.blinkTimer = 2.8 + Math.random() * 2.5;
    }
    if (this.blinkState > 0) {
      this.blinkState = Math.max(0, this.blinkState - dt * 5.2);
      const closed = Math.sin(this.blinkState * Math.PI);
      const lidAngle = THREE.MathUtils.lerp(-Math.PI * 0.58, 0.02, closed);
      bp.pilotEyelids.forEach((l) => (l.rotation.z = lidAngle));
      // Co-pilot gives a cute playful wink!
      bp.coPilotEyelids[0].rotation.z = lidAngle;
      bp.coPilotEyelids[1].rotation.z = -Math.PI * 0.58;
    }

    // Twinkling Christmas string lights along the wings
    bp.stringLights.forEach((sl) => {
      const pulse = 0.75 + 0.65 * Math.sin(t * 4.2 + sl.phase);
      sl.mat.emissiveIntensity = 1.1 + pulse * 1.9;
    });

    // 5. Animate landmarks (Statue of Liberty torch flicker, Big Ben hands, red bus!)
    const f = 1 + Math.sin(t * 11) * 0.09 + Math.cos(t * 17) * 0.05;
    this.landmarks.torchFlame.scale.set(f, f * 1.06, f);
    this.landmarks.torchLight.intensity = 6.0 + Math.sin(t * 12) * 1.4;
    this.landmarks.bigBenMinuteHand.rotation.z = -t * 0.12;
    this.landmarks.bigBenHourHand.rotation.z = -t * 0.01 - 0.8;
    this.landmarks.empireBeacon.scale.setScalar(0.85 + Math.max(0, Math.sin(t * 3.5)) * 0.35);
    // Miniature London bus drives happily back & forth across Westminster Bridge
    this.landmarks.bus.position.x = -4.2 + Math.sin(t * 0.35) * 3.1;

    // 6. Animate fluffy "50", stars inside, title sway, glowing dashed flight path & horizon clouds
    this.skyAndTitle.cloudFifty.position.y = 8.9 + Math.sin(t * 0.9) * 0.22;
    this.skyAndTitle.titleGroup.position.y = Math.sin(t * 0.75 + 0.5) * 0.15;
    this.skyAndTitle.starsInsideFifty.forEach((st, i) => {
      st.rotation.z = Math.sin(t * 1.5 + i) * 0.2;
      const sc = 0.85 + Math.sin(t * 3.4 + i * 1.1) * 0.22;
      st.scale.setScalar(sc);
    });

    // Traveling golden comet pulse sweeping continuously from London (0) -> New York (1)
    const cometPhase = (t * 0.34) % 1.25 - 0.125;
    const cheerBoost = this.cheerTimer > 0 ? 1.55 : 1.0;

    this.skyAndTitle.flightDashes.forEach((dash, i) => {
      const dist = Math.abs(dash.t - cometPhase);
      const comet = Math.max(0, 1 - dist / 0.16);
      const shimmer = 0.5 + 0.5 * Math.sin(t * 4.2 - i * 0.55);
      const glow = comet * 1.35 + shimmer * 0.35;

      const scaleThickness = (0.9 + comet * 0.45 + shimmer * 0.12) * (this.cheerTimer > 0 ? 1.12 : 1.0);
      dash.mesh.scale.set(scaleThickness, 0.95 + comet * 0.22, scaleThickness);
      dash.mat.emissiveIntensity = (1.15 + glow * 1.55) * cheerBoost;
      dash.mat.opacity = 0.72 + Math.min(0.28, comet * 0.35 + shimmer * 0.12);

      const haloScale = 1.0 + comet * 0.95 + shimmer * 0.22;
      dash.halo.scale.set(haloScale, haloScale, 1);
      dash.haloMat.opacity = Math.min(0.95, (0.34 + comet * 0.56 + shimmer * 0.12) * cheerBoost);
    });

    this.skyAndTitle.flightStars.forEach((star) => {
      const dist = Math.abs(star.t - cometPhase);
      const cometHit = Math.max(0, 1 - dist / 0.18);
      const twinkle = 0.5 + 0.5 * Math.sin(t * (star.isEndpoint ? 3.8 : 4.9) + star.phase);
      const spark = 0.84 + twinkle * 0.32 + cometHit * 0.35;

      star.group.scale.setScalar(star.baseScale * spark * (this.cheerTimer > 0 ? 1.15 : 1.0));
      star.group.rotation.z =
        (star.isEndpoint ? t * 0.35 : Math.sin(t * 1.3 + star.phase) * 0.22);
      star.coreMat.emissiveIntensity = (star.isEndpoint ? 1.9 : 1.45) + twinkle * 1.15 + cometHit * 1.4;
      star.haloMat.opacity = Math.min(
        1.0,
        (star.isEndpoint ? 0.58 : 0.4) + twinkle * 0.34 + cometHit * 0.38
      );
    });

    this.skyAndTitle.horizonClouds.forEach((cl, i) => {
      cl.position.y += Math.sin(t * 0.5 + i * 1.7) * 0.0025;
    });

    // 6b. Live glowing stardust tail trail behind the biplane
    this.trailSpawnTimer -= dt;
    const spawnInterval = this.cheerTimer > 0 ? 0.018 : 0.032;
    if (this.trailSpawnTimer <= 0) {
      this.trailSpawnTimer = spawnInterval;
      bp.root.updateMatrixWorld(false);
      this.trailTailOffset.set(-2.05, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.28);
      this.trailWorldPos.copy(this.trailTailOffset).applyMatrix4(bp.root.matrixWorld);

      const idx = this.trailCursor;
      const i3 = idx * 3;
      this.trailPositions[i3] = this.trailWorldPos.x;
      this.trailPositions[i3 + 1] = this.trailWorldPos.y;
      this.trailPositions[i3 + 2] = this.trailWorldPos.z;
      this.trailVelocities[i3] = -0.9 - Math.random() * 0.55;
      this.trailVelocities[i3 + 1] = (Math.random() - 0.42) * 0.45;
      this.trailVelocities[i3 + 2] = (Math.random() - 0.5) * 0.45;
      this.trailLives[idx] = 0;
      this.trailMaxLives[idx] = 0.9 + Math.random() * 0.65;
      this.trailCursor = (this.trailCursor + 1) % this.trailCount;
    }

    for (let i = 0; i < this.trailCount; i++) {
      const i3 = i * 3;
      const life = this.trailLives[i] + dt;
      this.trailLives[i] = life;
      if (life >= this.trailMaxLives[i]) {
        this.trailPositions[i3 + 1] = -999;
        continue;
      }
      this.trailPositions[i3] += this.trailVelocities[i3] * dt;
      this.trailPositions[i3 + 1] += this.trailVelocities[i3 + 1] * dt;
      this.trailPositions[i3 + 2] += this.trailVelocities[i3 + 2] * dt;

      const fade = 1 - life / this.trailMaxLives[i];
      const warmSpark = i % 3 === 0 ? 1.0 : 0.88;
      this.trailColors[i3] = fade * 1.0;
      this.trailColors[i3 + 1] = fade * warmSpark;
      this.trailColors[i3 + 2] = fade * (i % 4 === 0 ? 0.95 : 0.52);
    }
    this.trailGeo.attributes.position.needsUpdate = true;
    this.trailGeo.attributes.color.needsUpdate = true;

    // 7. Falling sparkling snowflakes
    const sPos = this.snowPositions;
    for (let i = 0; i < this.snowSpeeds.length; i++) {
      const i3 = i * 3;
      sPos[i3 + 1] -= this.snowSpeeds[i] * dt;
      sPos[i3] += Math.sin(t * 0.9 + i) * 0.25 * dt;
      if (sPos[i3 + 1] < 0) {
        sPos[i3 + 1] = 22;
        sPos[i3] = (Math.random() - 0.5) * 44;
      }
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;

    // 8. Celebratory fireworks particles
    this.nextAutoFirework -= dt;
    if (this.nextAutoFirework <= 0) {
      this.spawnFireworkBurst();
      this.nextAutoFirework = 4.2 + Math.random() * 2.8;
    }

    for (let i = this.fireworkParticles.length - 1; i >= 0; i--) {
      const p = this.fireworkParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fireworkParticles.splice(i, 1);
        continue;
      }
      p.vel.y -= 2.8 * dt;
      p.vel.multiplyScalar(0.985);
      p.pos.addScaledVector(p.vel, dt);
    }

    for (let i = 0; i < this.fireworkMax; i++) {
      const i3 = i * 3;
      if (i < this.fireworkParticles.length) {
        const p = this.fireworkParticles[i];
        const fade = 1 - p.life / p.maxLife;
        this.fireworkPosArr[i3] = p.pos.x;
        this.fireworkPosArr[i3 + 1] = p.pos.y;
        this.fireworkPosArr[i3 + 2] = p.pos.z;
        this.fireworkColArr[i3] = p.color.r * fade;
        this.fireworkColArr[i3 + 1] = p.color.g * fade;
        this.fireworkColArr[i3 + 2] = p.color.b * fade;
      } else {
        this.fireworkPosArr[i3 + 1] = -999;
      }
    }
    this.fireworkGeo.attributes.position.needsUpdate = true;
    this.fireworkGeo.attributes.color.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          m.dispose();
        });
      } else if (obj instanceof THREE.Sprite) {
        obj.material?.dispose();
      }
    });
    this.waterBumpTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

import * as THREE from 'three';
import { createRibbonBannerTexture, createSoftGlowTexture } from '../textures';

export interface FlightDashHandle {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  t: number;
}

export interface FlightStarHandle {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  haloMat: THREE.SpriteMaterial;
  baseScale: number;
  phase: number;
  t: number;
  isEndpoint: boolean;
}

export interface SkyAndTitleHandles {
  skyMaterial: THREE.ShaderMaterial;
  cloudFifty: THREE.Group;
  titleGroup: THREE.Group;
  starsInsideFifty: THREE.Mesh[];
  flightPathGroup: THREE.Group;
  flightDashes: FlightDashHandle[];
  flightStars: FlightStarHandle[];
  horizonClouds: THREE.Group[];
  sparklePoints: THREE.Points;
}

function createStarShape(outerR = 0.24, innerR = 0.09, points = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildFluffyCloud(scale = 1, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const puffs: Array<[number, number, number, number]> = [
    [-1.4, -0.1, 0, 0.72],
    [-0.65, 0.35, 0.1, 0.96],
    [0.25, 0.45, -0.05, 1.05],
    [1.15, 0.18, 0.08, 0.85],
    [1.65, -0.2, 0, 0.62],
    [-0.1, -0.28, 0.12, 0.76],
    [0.85, -0.32, -0.1, 0.7],
  ];
  const sGeo = new THREE.SphereGeometry(1, 16, 14);
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(sGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(r * 1.1, r * 0.88, r * 0.85);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

function buildCloudFifty(): { group: THREE.Group; stars: THREE.Mesh[] } {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8ee,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.9,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffe0ad),
    emissive: new THREE.Color(0xffdfa8),
    emissiveIntensity: 0.12,
  });
  const sphereGeo = new THREE.SphereGeometry(1, 16, 14);

  const addPuff = (x: number, y: number, r: number, zOff = 0) => {
    const m = new THREE.Mesh(sphereGeo, cloudMat);
    m.position.set(x, y, zOff);
    m.scale.set(r, r * 0.96, r * 0.76);
    m.castShadow = false;
    group.add(m);
  };

  // Sculpted fluffy "5" (centered around x = -2.05)
  const fivePts: Array<[number, number, number]> = [
    // top bar
    [-1.15, 1.55, 0.56], [-1.75, 1.58, 0.58], [-2.35, 1.55, 0.58], [-2.85, 1.5, 0.56],
    // vertical stem
    [-2.92, 0.96, 0.54], [-2.9, 0.36, 0.56],
    // curve shoulder
    [-2.42, 0.25, 0.58], [-1.85, 0.32, 0.58], [-1.32, 0.14, 0.56],
    // outer belly
    [-1.08, -0.4, 0.58], [-1.12, -0.98, 0.58],
    // bottom arc
    [-1.56, -1.42, 0.56], [-2.18, -1.5, 0.58], [-2.76, -1.32, 0.55], [-3.05, -0.9, 0.5],
  ];
  fivePts.forEach(([x, y, r], i) => addPuff(x, y, r, (i % 2 === 0 ? 0.08 : -0.06)));

  // Sculpted fluffy "0" (centered around x = +2.05)
  const zeroCount = 16;
  for (let i = 0; i < zeroCount; i++) {
    const a = (i / zeroCount) * Math.PI * 2;
    const x = 2.05 + Math.cos(a) * 1.15;
    const y = Math.sin(a) * 1.48;
    const r = 0.54 + (i % 2 === 0 ? 0.06 : -0.02);
    addPuff(x, y, r, (i % 2 === 0 ? 0.07 : -0.06));
  }

  // Sparkling gold 3D stars nestled directly in the fluffy "50" (echoing the artwork!)
  const starGeo = createStarShape(0.24, 0.085, 4);
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe27a,
    emissive: 0xffb833,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.85,
  });

  const starPositions: Array<[number, number, number, number]> = [
    [-2.5, 1.56, 0.52, 0.9],
    [-1.35, 1.46, 0.52, 0.72],
    [-2.82, 0.52, 0.5, 0.7],
    [-1.24, -0.58, 0.52, 1.0],
    [-2.22, -1.46, 0.52, 0.78],
    [1.1, 0.88, 0.52, 0.88],
    [3.02, 0.6, 0.52, 0.8],
    [2.98, -0.78, 0.52, 0.95],
    [1.06, -0.68, 0.52, 0.74],
    [2.05, 1.5, 0.52, 0.82],
  ];

  const stars: THREE.Mesh[] = [];
  starPositions.forEach(([x, y, z, sc]) => {
    const st = new THREE.Mesh(starGeo, starMat);
    st.position.set(x, y, z);
    st.scale.setScalar(sc);
    group.add(st);
    stars.push(st);
  });

  return { group, stars };
}

export function buildSkyAndTitle(anisotropy: number): SkyAndTitleHandles {
  // Custom GLSL sky dome gradient (smoothly morphable across moods!)
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x132247) },
      uMidColor: { value: new THREE.Color(0x2f4378) },
      uHorizonColor: { value: new THREE.Color(0xe69870) },
      uBottomColor: { value: new THREE.Color(0x182b4d) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.24, 0.85, h);
          col = mix(uHorizonColor, uMidColor, t1);
          col = mix(col, uTopColor, t2);
        } else {
          col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.35, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // Sculpted "50" cloud centerpiece
  const { group: cloudFifty, stars: starsInsideFifty } = buildCloudFifty();
  cloudFifty.position.set(0.2, 8.9, -4.6);

  // Arched "MERRY 50th" & "LONDON TO NEW YORK" ribbon floating above
  const titleGroup = new THREE.Group();
  const titleTex = createRibbonBannerTexture(anisotropy, 'MERRY BIRTHDAY', 'title');
  const titlePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 3.38),
    new THREE.MeshBasicMaterial({
      map: titleTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  titlePlane.position.set(0, 14.3, -4.8);
  titleGroup.add(titlePlane);

  const ribbonTex = createRibbonBannerTexture(anisotropy, 'LONDON TO NEW YORK', 'ribbon');
  const ribbonGeo = new THREE.CylinderGeometry(16, 16, 1.8, 36, 1, true, -0.35, 0.70);
  const ribbonMesh = new THREE.Mesh(
    ribbonGeo,
    new THREE.MeshStandardMaterial({
      map: ribbonTex,
      transparent: true,
      roughness: 0.42,
      metalness: 0.14,
      emissive: new THREE.Color(0x6e1222),
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  ribbonMesh.position.set(0, 12.1, -20.5);
  titleGroup.add(ribbonMesh);

  // Glowing dashed transatlantic flight path (London Big Ben -> New York Statue of Liberty)
  const arcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.2, 6.2, -1.0),
    new THREE.Vector3(-4.6, 6.9, 0.25),
    new THREE.Vector3(-0.3, 6.1, 0.75),
    new THREE.Vector3(3.9, 6.85, 0.25),
    new THREE.Vector3(8.1, 7.25, -0.1),
  ]);

  const flightPathGroup = new THREE.Group();
  const dashGlowTex = createSoftGlowTexture();
  const upAxis = new THREE.Vector3(0, 1, 0);

  // Soft golden ribbon dashes with additive glow halos
  const flightDashes: FlightDashHandle[] = [];
  const dashGeo = new THREE.CapsuleGeometry(0.075, 0.44, 6, 10);
  const dashCount = 19;
  for (let i = 0; i < dashCount; i++) {
    const t = 0.03 + (i / (dashCount - 1)) * 0.94;
    const p = arcCurve.getPoint(t);
    const tangent = arcCurve.getTangent(t).normalize();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffebb0,
      emissive: 0xffb833,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.95,
    });
    const mesh = new THREE.Mesh(dashGeo, mat);
    mesh.position.copy(p);
    mesh.quaternion.setFromUnitVectors(upAxis, tangent);
    flightPathGroup.add(mesh);

    const haloMat = new THREE.SpriteMaterial({
      map: dashGlowTex,
      color: 0xffcb5c,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(p);
    halo.scale.set(1.15, 1.15, 1);
    flightPathGroup.add(halo);

    flightDashes.push({ mesh, mat, halo, haloMat, t });
  }

  // Twinkling 3D star markers along the route (radiant 8-point stars at London & NYC)
  const waypointStarGeo = createStarShape(0.28, 0.095, 4);
  const endpointStarGeo = createStarShape(0.42, 0.14, 8);
  const starStops: Array<{ t: number; scale: number; isEndpoint: boolean; color: number; emissive: number }> = [
    { t: 0.0, scale: 1.12, isEndpoint: true, color: 0xfff3c4, emissive: 0xffc13b },
    { t: 0.17, scale: 0.88, isEndpoint: false, color: 0xfff7dc, emissive: 0xffd166 },
    { t: 0.34, scale: 0.96, isEndpoint: false, color: 0xffeaa8, emissive: 0xffb833 },
    { t: 0.5, scale: 1.06, isEndpoint: false, color: 0xffffff, emissive: 0xffd86b },
    { t: 0.67, scale: 0.94, isEndpoint: false, color: 0xffeaa8, emissive: 0xffb833 },
    { t: 0.84, scale: 0.88, isEndpoint: false, color: 0xfff7dc, emissive: 0xffd166 },
    { t: 1.0, scale: 1.18, isEndpoint: true, color: 0xfff3c4, emissive: 0xffb326 },
  ];

  const flightStars: FlightStarHandle[] = [];
  starStops.forEach((stop, i) => {
    const pos = arcCurve.getPoint(stop.t);
    const group = new THREE.Group();
    group.position.copy(pos);

    const coreMat = new THREE.MeshStandardMaterial({
      color: stop.color,
      emissive: stop.emissive,
      emissiveIntensity: stop.isEndpoint ? 2.15 : 1.75,
      roughness: 0.16,
      metalness: 0.72,
    });
    const starMesh = new THREE.Mesh(
      stop.isEndpoint ? endpointStarGeo : waypointStarGeo,
      coreMat
    );
    group.add(starMesh);

    const haloMat = new THREE.SpriteMaterial({
      map: dashGlowTex,
      color: stop.isEndpoint ? 0xffd66b : 0xffe599,
      transparent: true,
      opacity: stop.isEndpoint ? 0.82 : 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    const haloSize = stop.isEndpoint ? 2.05 : 1.4;
    halo.scale.set(haloSize, haloSize, 1);
    group.add(halo);

    group.scale.setScalar(stop.scale);
    flightPathGroup.add(group);
    flightStars.push({
      group,
      coreMat,
      haloMat,
      baseScale: stop.scale,
      phase: i * 1.15,
      t: stop.t,
      isEndpoint: stop.isEndpoint,
    });
  });

  // Stylized floating Pixar clouds around flanks
  const flankCloudMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4eee8,
    roughness: 0.82,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffd7b0),
  });
  const horizonClouds: THREE.Group[] = [];
  const cloudPlacements: Array<[number, number, number, number]> = [
    [-13.5, 9.6, -7.2, 1.35],
    [-10.2, 12.5, -10.0, 1.1],
    [12.8, 9.8, -8.5, 1.45],
    [10.2, 12.2, -10.2, 1.05],
    [-4.5, 11.4, -12.0, 1.25],
    [4.8, 10.6, -12.4, 1.18],
  ];
  cloudPlacements.forEach(([x, y, z, s]) => {
    const cl = buildFluffyCloud(s, flankCloudMat);
    cl.position.set(x, y, z);
    horizonClouds.push(cl);
  });

  // Twinkling background starfield
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  let seed = 404;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42;
    const rad = 52 + rand() * 18;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
    starPos[i * 3 + 1] = Math.cos(phi) * rad + 4;
    starPos[i * 3 + 2] = -Math.abs(Math.sin(phi) * Math.sin(theta) * rad) - 6;

    const warm = rand() > 0.45;
    starColors[i * 3] = warm ? 1.0 : 0.85;
    starColors[i * 3 + 1] = warm ? 0.94 : 0.92;
    starColors[i * 3 + 2] = warm ? 0.72 : 1.0;
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const sparklePoints = new THREE.Points(
    spGeo,
    new THREE.PointsMaterial({
      size: 0.75,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  return {
    skyMaterial,
    cloudFifty,
    titleGroup,
    starsInsideFifty,
    flightPathGroup,
    flightDashes,
    flightStars,
    horizonClouds,
    sparklePoints,
  };
}

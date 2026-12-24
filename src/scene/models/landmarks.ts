import * as THREE from 'three';
import { createBigBenClockTexture, createSkyscraperWindowTexture } from '../textures';

export interface LandmarkHandles {
  londonGroup: THREE.Group;
  nycGroup: THREE.Group;
  torchFlame: THREE.Group;
  torchLight: THREE.PointLight;
  bigBenHourHand: THREE.Object3D;
  bigBenMinuteHand: THREE.Object3D;
  empireBeacon: THREE.Mesh;
  bus: THREE.Group;
}

function buildHollyWreath(radius: number, tubeRadius: number, bowScale = 1): THREE.Group {
  const wreath = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x1e6b36,
    roughness: 0.62,
    metalness: 0.04,
  });
  const leafLightMat = new THREE.MeshStandardMaterial({
    color: 0x2f8a48,
    roughness: 0.56,
    metalness: 0.04,
  });
  const berryMat = new THREE.MeshPhysicalMaterial({
    color: 0xc81d2f,
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xc41a2c,
    roughness: 0.45,
    metalness: 0.05,
  });

  // Sculpted foliage ring
  const core = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tubeRadius, 12, 32),
    leafMat
  );
  core.castShadow = true;
  wreath.add(core);

  // Overlapping leafy sprigs around wreath
  const sprigGeo = new THREE.ConeGeometry(tubeRadius * 1.15, tubeRadius * 2.4, 5);
  const count = 18;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const leaf = new THREE.Mesh(sprigGeo, i % 2 === 0 ? leafMat : leafLightMat);
    leaf.position.set(Math.cos(a) * radius, Math.sin(a) * radius, tubeRadius * 0.45);
    leaf.rotation.z = a + Math.PI * 0.25;
    leaf.rotation.x = 0.25;
    wreath.add(leaf);
  }

  // Glossy red berries clusters
  const berryGeo = new THREE.SphereGeometry(tubeRadius * 0.42, 10, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    for (let j = 0; j < 3; j++) {
      const b = new THREE.Mesh(berryGeo, berryMat);
      const off = (j - 1) * tubeRadius * 0.55;
      b.position.set(
        Math.cos(a) * (radius + off * 0.3),
        Math.sin(a) * (radius + off * 0.3),
        tubeRadius * 1.1 + (j === 1 ? tubeRadius * 0.25 : 0)
      );
      b.position.x += Math.cos(a + 1.57) * off * 0.65;
      b.position.y += Math.sin(a + 1.57) * off * 0.65;
      wreath.add(b);
    }
  }

  // Satin red bow at bottom
  const bow = new THREE.Group();
  bow.position.set(0, -radius * 0.92, tubeRadius * 1.2);
  bow.scale.setScalar(bowScale);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(tubeRadius * 0.95, 12, 12), ribbonMat);
  bow.add(knot);

  const loopGeo = new THREE.TorusGeometry(tubeRadius * 1.35, tubeRadius * 0.5, 10, 18);
  const leftLoop = new THREE.Mesh(loopGeo, ribbonMat);
  leftLoop.position.set(-tubeRadius * 1.4, tubeRadius * 0.25, 0);
  leftLoop.scale.set(1.15, 0.72, 0.55);
  leftLoop.rotation.z = 0.25;
  bow.add(leftLoop);

  const rightLoop = leftLoop.clone();
  rightLoop.position.x = -leftLoop.position.x;
  rightLoop.rotation.z = -0.25;
  bow.add(rightLoop);

  const tailGeo = new THREE.BoxGeometry(tubeRadius * 0.75, tubeRadius * 2.5, tubeRadius * 0.22);
  const leftTail = new THREE.Mesh(tailGeo, ribbonMat);
  leftTail.position.set(-tubeRadius * 0.65, -tubeRadius * 1.4, -tubeRadius * 0.1);
  leftTail.rotation.z = 0.22;
  bow.add(leftTail);

  const rightTail = leftTail.clone();
  rightTail.position.x = -leftTail.position.x;
  rightTail.rotation.z = -0.22;
  bow.add(rightTail);

  wreath.add(bow);
  return wreath;
}

export function buildLandmarks(anisotropy: number): LandmarkHandles {
  const londonGroup = new THREE.Group();
  const nycGroup = new THREE.Group();

  // Shared materials
  const stoneWarmMat = new THREE.MeshStandardMaterial({
    color: 0xd9be8a,
    roughness: 0.78,
    metalness: 0.04,
  });
  const stoneDarkMat = new THREE.MeshStandardMaterial({
    color: 0x8f7c5c,
    roughness: 0.84,
    metalness: 0.05,
  });
  const roofSlateMat = new THREE.MeshStandardMaterial({
    color: 0x3b495c,
    roughness: 0.55,
    metalness: 0.22,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b647,
    roughness: 0.28,
    metalness: 0.88,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fc,
    roughness: 0.85,
    metalness: 0.02,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0be,
    emissive: 0xffc65c,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const parlTex = createSkyscraperWindowTexture(anisotropy, 'parliament');
  const parlWallMat = new THREE.MeshStandardMaterial({
    map: parlTex.map,
    emissiveMap: parlTex.emissiveMap,
    emissive: new THREE.Color(0xffbe6b),
    emissiveIntensity: 1.05,
    roughness: 0.72,
    metalness: 0.08,
  });

  // =============================================
  // LONDON EMBANKMENT, PARLIAMENT & BIG BEN (Left)
  // =============================================
  const londonBase = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 1.3, 6.2),
    stoneDarkMat
  );
  londonBase.position.set(-10.8, 0.35, -2.5);
  londonBase.receiveShadow = true;
  londonBase.castShadow = true;
  londonGroup.add(londonBase);

  // Subtle snowy embankment top
  const londonSnow = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.16, 6.3),
    snowCapMat
  );
  londonSnow.position.set(-10.8, 1.05, -2.5);
  londonSnow.receiveShadow = true;
  londonGroup.add(londonSnow);

  // Houses of Parliament main facade
  const parliament = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.0, 2.8), parlWallMat);
  parliament.position.set(-12.8, 2.6, -2.8);
  parliament.castShadow = true;
  parliament.receiveShadow = true;
  londonGroup.add(parliament);

  // Parliament pitched roof + snow cap
  const parlRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.7, 7.0, 4),
    roofSlateMat
  );
  parlRoof.rotation.z = Math.PI / 2;
  parlRoof.rotation.y = Math.PI / 4;
  parlRoof.scale.set(0.6, 1, 1.0);
  parlRoof.position.set(-12.8, 4.35, -2.8);
  parlRoof.castShadow = true;
  londonGroup.add(parlRoof);

  // Small Gothic turrets on Parliament
  for (let i = 0; i < 4; i++) {
    const tx = -15.6 + i * 1.9;
    const turret = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.0, 0.55), stoneWarmMat);
    turret.position.set(tx, 3.1, -1.6);
    turret.castShadow = true;
    londonGroup.add(turret);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 4), goldTrimMat);
    spire.position.set(tx, 5.7, -1.6);
    spire.rotation.y = Math.PI / 4;
    londonGroup.add(spire);
  }

  // Big Ben (Elizabeth Tower)
  const bigBen = new THREE.Group();
  bigBen.position.set(-8.6, 1.1, -2.4);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.85, 6.2, 1.85), parlWallMat);
  shaft.position.y = 3.1;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  bigBen.add(shaft);

  // Corner buttresses
  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-0.9, 0.9]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.4, 0.24), stoneWarmMat);
      col.position.set(sx, 3.2, sz);
      bigBen.add(col);
    }
  }

  // Clock housing cube
  const clockHouse = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 2.15), stoneWarmMat);
  clockHouse.position.y = 6.9;
  clockHouse.castShadow = true;
  bigBen.add(clockHouse);

  const clockTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 2.3), goldTrimMat);
  clockTrim.position.y = 5.82;
  bigBen.add(clockTrim);
  const clockTrimTop = clockTrim.clone();
  clockTrimTop.position.y = 7.98;
  bigBen.add(clockTrimTop);

  // Glowing clock faces (front + back + sides)
  const clockTex = createBigBenClockTexture(anisotropy);
  const clockFaceMat = new THREE.MeshStandardMaterial({
    map: clockTex,
    emissiveMap: clockTex,
    emissive: new THREE.Color(0xffe194),
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.1,
  });

  const faceGeo = new THREE.CircleGeometry(0.84, 32);
  const frontFace = new THREE.Mesh(faceGeo, clockFaceMat);
  frontFace.position.set(0, 6.9, 1.09);
  bigBen.add(frontFace);

  const backFace = new THREE.Mesh(faceGeo, clockFaceMat);
  backFace.position.set(0, 6.9, -1.09);
  backFace.rotation.y = Math.PI;
  bigBen.add(backFace);

  const rightFace = new THREE.Mesh(faceGeo, clockFaceMat);
  rightFace.position.set(1.09, 6.9, 0);
  rightFace.rotation.y = Math.PI / 2;
  bigBen.add(rightFace);

  const leftFace = new THREE.Mesh(faceGeo, clockFaceMat);
  leftFace.position.set(-1.09, 6.9, 0);
  leftFace.rotation.y = -Math.PI / 2;
  bigBen.add(leftFace);

  // Animated clock hands on front face
  const handMat = new THREE.MeshStandardMaterial({
    color: 0x1e1812,
    roughness: 0.35,
    metalness: 0.7,
  });
  const bigBenHourHand = new THREE.Object3D();
  bigBenHourHand.position.set(0, 6.9, 1.12);
  const hourMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.04), handMat);
  hourMesh.position.y = 0.2;
  bigBenHourHand.add(hourMesh);
  bigBen.add(bigBenHourHand);

  const bigBenMinuteHand = new THREE.Object3D();
  bigBenMinuteHand.position.set(0, 6.9, 1.14);
  const minMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68, 0.04), handMat);
  minMesh.position.y = 0.3;
  bigBenMinuteHand.add(minMesh);
  bigBen.add(bigBenMinuteHand);

  // Tiered Victorian spire roof
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.0, 1.75), roofSlateMat);
  belfry.position.y = 8.48;
  bigBen.add(belfry);

  const spireMain = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.7, 4), roofSlateMat);
  spireMain.position.y = 10.3;
  spireMain.rotation.y = Math.PI / 4;
  spireMain.castShadow = true;
  bigBen.add(spireMain);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 8), lampGlowMat);
  lantern.position.y = 11.75;
  bigBen.add(lantern);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), goldTrimMat);
  finial.position.y = 12.4;
  bigBen.add(finial);

  londonGroup.add(bigBen);

  // Classic 3-arch Westminster Bridge extending toward center water
  const bridgeGroup = new THREE.Group();
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e58,
    roughness: 0.62,
    metalness: 0.25,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.38, 1.85), stoneDarkMat);
  deck.position.set(-4.2, 1.25, -0.5);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);

  // Side parapets
  const parapetGeo = new THREE.BoxGeometry(9.6, 0.22, 0.16);
  const pFront = new THREE.Mesh(parapetGeo, bridgeMat);
  pFront.position.set(-4.2, 1.52, 0.35);
  bridgeGroup.add(pFront);
  const pBack = pFront.clone();
  pBack.position.z = -1.35;
  bridgeGroup.add(pBack);

  // Arches & piers
  for (let i = 0; i < 4; i++) {
    const px = -8.4 + i * 2.8;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 1.95), stoneWarmMat);
    pier.position.set(px, 0.45, -0.5);
    pier.castShadow = true;
    bridgeGroup.add(pier);

    if (i < 3) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.18, 10, 20, Math.PI),
        bridgeMat
      );
      arch.position.set(px + 1.4, 0.05, 0.36);
      bridgeGroup.add(arch);
      const archBack = arch.clone();
      archBack.position.z = -1.36;
      bridgeGroup.add(archBack);
    }

    // Glowing Victorian bridge lamps
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.72, 6), bridgeMat);
    post.position.set(px, 1.85, 0.32);
    bridgeGroup.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lampGlowMat);
    globe.position.set(px, 2.28, 0.32);
    bridgeGroup.add(globe);
  }

  // Cute miniature London Red Double-Decker Bus crossing the bridge!
  const bus = new THREE.Group();
  const busRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc1f2b,
    roughness: 0.25,
    metalness: 0.1,
    clearcoat: 0.9,
  });
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.38), busRedMat);
  busBody.position.y = 0.34;
  bus.add(busBody);
  const busWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.14, 0.4),
    lampGlowMat
  );
  busWin.position.y = 0.48;
  bus.add(busWin);
  const busWin2 = busWin.clone();
  busWin2.position.y = 0.28;
  bus.add(busWin2);
  const wheelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.42, 10);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.9 });
  for (const wx of [-0.28, 0.28]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.1, 0);
    bus.add(w);
  }
  bus.position.set(-4.6, 1.44, -0.35);
  bridgeGroup.add(bus);

  londonGroup.add(bridgeGroup);

  // =============================================
  // NEW YORK HARBOR, LIBERTY & SKYLINE (Right)
  // =============================================
  const nycTex = createSkyscraperWindowTexture(anisotropy, 'warm');
  const artDecoTex = createSkyscraperWindowTexture(anisotropy, 'artdeco');

  const skyscraperMat = new THREE.MeshStandardMaterial({
    map: nycTex.map,
    emissiveMap: nycTex.emissiveMap,
    emissive: new THREE.Color(0xffcd78),
    emissiveIntensity: 1.0,
    roughness: 0.48,
    metalness: 0.32,
  });
  const artDecoMat = new THREE.MeshStandardMaterial({
    map: artDecoTex.map,
    emissiveMap: artDecoTex.emissiveMap,
    emissive: new THREE.Color(0xffe09c),
    emissiveIntensity: 1.05,
    roughness: 0.42,
    metalness: 0.38,
  });

  // Manhattan Island base
  const manhattanBase = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 1.15, 7.2),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85, metalness: 0.08 })
  );
  manhattanBase.position.set(10.8, 0.3, -3.2);
  manhattanBase.receiveShadow = true;
  nycGroup.add(manhattanBase);

  // Empire State Building
  const empire = new THREE.Group();
  empire.position.set(13.2, 0.9, -4.1);
  const esbBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.0), artDecoMat);
  esbBase.position.y = 1.1;
  esbBase.castShadow = true;
  empire.add(esbBase);
  const esbMid = new THREE.Mesh(new THREE.BoxGeometry(1.95, 5.2, 1.55), artDecoMat);
  esbMid.position.y = 4.8;
  esbMid.castShadow = true;
  empire.add(esbMid);
  const esbTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 1.1), artDecoMat);
  esbTop.position.y = 8.2;
  empire.add(esbTop);
  const esbCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 1.2, 8), goldTrimMat);
  esbCrown.position.y = 9.6;
  empire.add(esbCrown);
  const esbSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.14, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xe5ecf5, roughness: 0.25, metalness: 0.9 })
  );
  esbSpire.position.y = 11.2;
  empire.add(esbSpire);
  const empireBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xff3b52,
      emissive: 0xff2b47,
      emissiveIntensity: 3.0,
    })
  );
  empireBeacon.position.y = 12.35;
  empire.add(empireBeacon);
  nycGroup.add(empire);

  // Chrysler Building with iconic silver sunburst terraced crown
  const chrysler = new THREE.Group();
  chrysler.position.set(7.1, 0.9, -4.3);
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 5.4, 1.5), skyscraperMat);
  chBody.position.y = 2.7;
  chBody.castShadow = true;
  chrysler.add(chBody);
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.2,
    metalness: 0.92,
  });
  for (let tier = 0; tier < 4; tier++) {
    const r = 0.85 - tier * 0.16;
    const archDome = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), silverMat);
    archDome.position.y = 5.4 + tier * 0.52;
    archDome.scale.y = 0.9;
    chrysler.add(archDome);
  }
  const chSpire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.8, 8), silverMat);
  chSpire.position.y = 8.4;
  chrysler.add(chSpire);
  nycGroup.add(chrysler);

  // Flanking Manhattan towers for rich skyline silhouette
  const towerSpecs: Array<[number, number, number, number, number, boolean]> = [
    [5.4, -3.6, 1.4, 3.6, 1.3, false],
    [8.9, -4.8, 1.8, 5.2, 1.5, true],
    [10.9, -3.6, 1.6, 4.4, 1.4, false],
    [15.4, -3.3, 1.45, 4.8, 1.45, true],
    [11.3, -5.4, 2.0, 6.1, 1.5, false],
  ];
  towerSpecs.forEach(([x, z, w, h, d, alt]) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), alt ? artDecoMat : skyscraperMat);
    t.position.set(x, 0.9 + h / 2, z);
    t.castShadow = true;
    t.receiveShadow = true;
    nycGroup.add(t);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.14, d * 1.02), snowCapMat);
    roof.position.set(x, 0.9 + h + 0.06, z);
    nycGroup.add(roof);
  });

  // Liberty Island + Fort Wood Star Bastion + Pedestal + Statue of Liberty
  const libertyIsland = new THREE.Group();
  libertyIsland.position.set(9.1, 0.1, -0.3);

  const islandBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.9, 0.75, 11),
    new THREE.MeshStandardMaterial({ color: 0x5c645a, roughness: 0.9 })
  );
  islandBase.position.y = 0.2;
  islandBase.receiveShadow = true;
  libertyIsland.add(islandBase);

  const islandSnow = new THREE.Mesh(
    new THREE.CylinderGeometry(3.25, 3.4, 0.16, 11),
    snowCapMat
  );
  islandSnow.position.y = 0.62;
  islandSnow.receiveShadow = true;
  libertyIsland.add(islandSnow);

  // Fort Wood star bastion (layered rotated stars)
  const fortMat = new THREE.MeshStandardMaterial({ color: 0xb9a88c, roughness: 0.82 });
  const fortA = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 2.8), fortMat);
  fortA.position.y = 1.1;
  fortA.castShadow = true;
  libertyIsland.add(fortA);
  const fortB = fortA.clone();
  fortB.rotation.y = Math.PI / 4;
  libertyIsland.add(fortB);

  // Pedestal
  const pedLower = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.2, 1.85), stoneWarmMat);
  pedLower.position.y = 2.65;
  pedLower.castShadow = true;
  libertyIsland.add(pedLower);

  const pedCornice = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 2.15), stoneDarkMat);
  pedCornice.position.y = 3.8;
  libertyIsland.add(pedCornice);

  // Sculpted Statue of Liberty (Pixar-charming verdigris copper!)
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0x5ea895,
    roughness: 0.48,
    metalness: 0.34,
  });
  const copperHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x76c2ae,
    roughness: 0.42,
    metalness: 0.3,
  });

  const lady = new THREE.Group();
  lady.position.y = 3.92;

  // Flowing draped gown
  const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 2.9, 14), copperMat);
  gown.position.y = 1.45;
  gown.castShadow = true;
  lady.add(gown);

  // Draped shoulder sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 10, 18), copperHighlightMat);
  sash.position.set(0.05, 2.2, 0.06);
  sash.rotation.set(0.65, 0.2, 0.55);
  lady.add(sash);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 1.25, 12), copperMat);
  torso.position.y = 2.8;
  torso.castShadow = true;
  lady.add(torso);

  // Festive holly wreath around Lady Liberty's waist/chest (straight from the artwork!)
  const libertyWreath = buildHollyWreath(0.64, 0.13, 0.95);
  libertyWreath.position.set(0, 2.45, 0.56);
  lady.add(libertyWreath);

  // Head + Crown spikes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), copperHighlightMat);
  head.position.y = 3.82;
  head.castShadow = true;
  lady.add(head);

  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 8, 18), copperMat);
  crownBand.position.set(0, 4.08, 0.02);
  crownBand.rotation.x = Math.PI / 2 - 0.15;
  lady.add(crownBand);

  // 7 iconic rays
  const rayGeo = new THREE.ConeGeometry(0.06, 0.58, 5);
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.15;
    const ray = new THREE.Mesh(rayGeo, copperHighlightMat);
    ray.position.set(Math.sin(a) * 0.44, 4.2 + Math.cos(a) * 0.2, Math.cos(a) * 0.08);
    ray.rotation.z = -a * 0.85;
    lady.add(ray);
  }

  // Left arm holding tablet
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.9, 6, 10), copperMat);
  leftArm.position.set(0.56, 2.75, 0.14);
  leftArm.rotation.z = 0.22;
  lady.add(leftArm);

  const tablet = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.65, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x4b8f7e, roughness: 0.5, metalness: 0.25 })
  );
  tablet.position.set(0.66, 2.75, 0.28);
  tablet.rotation.set(-0.15, 0.3, -0.2);
  lady.add(tablet);

  // Raised right arm holding glowing golden torch
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.55, 6, 10), copperMat);
  rightArm.position.set(-0.56, 4.15, 0.12);
  rightArm.rotation.z = 0.16;
  lady.add(rightArm);

  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.65, 10), copperMat);
  torchHandle.position.set(-0.7, 5.15, 0.12);
  lady.add(torchHandle);

  const torchCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.11, 0.22, 12), goldTrimMat);
  torchCup.position.set(-0.7, 5.5, 0.12);
  lady.add(torchCup);

  // Animated glowing flame
  const torchFlame = new THREE.Group();
  torchFlame.position.set(-0.7, 5.65, 0.12);
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.72, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xff8a1a,
      emissiveIntensity: 3.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.92,
    })
  );
  outerFlame.position.y = 0.3;
  torchFlame.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.45, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfffce0,
      emissive: 0xffe694,
      emissiveIntensity: 4.0,
      roughness: 0.1,
    })
  );
  innerFlame.position.y = 0.22;
  torchFlame.add(innerFlame);
  lady.add(torchFlame);

  const torchLight = new THREE.PointLight(0xffb44c, 6.5, 16, 1.4);
  torchLight.position.set(-0.7, 6.0, 0.4);
  lady.add(torchLight);

  libertyIsland.add(lady);
  nycGroup.add(libertyIsland);

  return {
    londonGroup,
    nycGroup,
    torchFlame,
    torchLight,
    bigBenHourHand,
    bigBenMinuteHand,
    empireBeacon,
    bus,
  };
}

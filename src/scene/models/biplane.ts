import * as THREE from 'three';
import { createLeatherTexture, createScarfTexture } from '../textures';

export interface BiplaneHandles {
  root: THREE.Group;
  propeller: THREE.Group;
  propBlur: THREE.Mesh;
  pilotEarL: THREE.Object3D;
  pilotEarR: THREE.Object3D;
  coPilotEarL: THREE.Object3D;
  coPilotEarR: THREE.Object3D;
  pilotHead: THREE.Group;
  coPilotHead: THREE.Group;
  coPilotWaveArm: THREE.Group;
  pilotScarfSegments: THREE.Object3D[];
  coPilotScarfSegments: THREE.Object3D[];
  pilotEyelids: THREE.Mesh[];
  coPilotEyelids: THREE.Mesh[];
  stringLights: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; phase: number; baseHex: number }>;
}

function buildBunnyAviator(
  furHex: number,
  innerEarHex: number,
  scarfTex: THREE.CanvasTexture,
  leatherMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
  lensMat: THREE.MeshPhysicalMaterial,
  isWaving: boolean
) {
  const bunny = new THREE.Group();

  // Pixar-soft plush fur material (subtle sheen + warm softness)
  const furMat = new THREE.MeshPhysicalMaterial({
    color: furHex,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.85,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xfff5e8),
  });
  const snoutMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f0,
    roughness: 0.72,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xffffff),
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: innerEarHex,
    roughness: 0.68,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf4939b,
    roughness: 0.6,
    transparent: true,
    opacity: 0.72,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x161210,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: 0xf27d8b,
    roughness: 0.25,
    clearcoat: 0.7,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    map: scarfTex,
    roughness: 0.75,
    metalness: 0.0,
  });

  // Cozy round shoulders/torso peeking out of cockpit
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), furMat);
  body.scale.set(1.0, 0.92, 0.95);
  body.position.y = 0.22;
  body.castShadow = true;
  bunny.add(body);

  // Aviator leather collar vest hint
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.09, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0xfaf2e4, roughness: 0.9 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.52;
  bunny.add(collar);

  // Expressive oversized Pixar head
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.44, 24, 20), furMat);
  cranium.scale.set(1.08, 0.96, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  // Chubby plush cheeks
  const cheekGeo = new THREE.SphereGeometry(0.24, 16, 14);
  const cL = new THREE.Mesh(cheekGeo, furMat);
  cL.position.set(0.22, -0.1, 0.28);
  cL.scale.set(1.15, 0.88, 0.85);
  head.add(cL);
  const cR = cL.clone();
  cR.position.z = -0.28;
  head.add(cR);

  // White muzzle (facing +X in biplane local space!)
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), snoutMat);
  muzzle.position.set(0.39, -0.1, 0);
  muzzle.scale.set(0.75, 0.85, 1.25);
  head.add(muzzle);

  // Cute pink nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), noseMat);
  nose.position.set(0.51, -0.02, 0);
  nose.scale.set(0.85, 0.72, 1.15);
  head.add(nose);

  // Rosy blush spots
  const blushGeo = new THREE.SphereGeometry(0.075, 10, 10);
  const bL = new THREE.Mesh(blushGeo, cheekMat);
  bL.position.set(0.41, -0.11, 0.26);
  bL.scale.set(0.4, 0.65, 1.0);
  head.add(bL);
  const bR = bL.clone();
  bR.position.z = -0.26;
  head.add(bR);

  // Happy smile curve
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x3a201c, roughness: 0.4 })
  );
  smile.position.set(0.48, -0.14, 0);
  smile.rotation.y = Math.PI / 2;
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Glossy oversized Pixar eyes + double catchlights + eyelids
  const eyelids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.38, 0.07, side * 0.16);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), eyeMat);
    eyeball.scale.set(0.7, 1.15, 0.92);
    eyeGroup.add(eyeball);

    const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), catchlightMat);
    catch1.position.set(0.056, 0.036, side * 0.026);
    eyeGroup.add(catch1);

    const catch2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), catchlightMat);
    catch2.position.set(0.056, -0.025, -side * 0.02);
    eyeGroup.add(catch2);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.104, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      furMat
    );
    lid.scale.set(0.72, 1.15, 0.94);
    lid.rotation.z = -Math.PI * 0.58; // open by default
    eyeGroup.add(lid);
    eyelids.push(lid);

    head.add(eyeGroup);
  }

  // Stitched brown leather aviator helmet (top + side ear flaps)
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.468, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    leatherMat
  );
  cap.position.y = 0.02;
  cap.rotation.z = 0.12;
  cap.castShadow = true;
  head.add(cap);

  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.09), leatherMat);
    flap.position.set(-0.02, -0.06, side * 0.44);
    flap.rotation.z = 0.08;
    flap.rotation.x = side * 0.12;
    head.add(flap);
  }

  // Brass aviator goggles perched on helmet brow!
  const goggleStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.465, 0.038, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.72 })
  );
  goggleStrap.position.set(-0.01, 0.24, 0);
  goggleStrap.rotation.x = Math.PI / 2;
  goggleStrap.rotation.y = 0.15;
  head.add(goggleStrap);

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 18), brassMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(0.42, 0.27, side * 0.17);
    rim.rotation.y = -side * 0.22;
    head.add(rim);

    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), lensMat);
    lens.scale.set(0.35, 1, 1);
    lens.position.set(0.465, 0.27, side * 0.18);
    lens.rotation.y = -side * 0.22;
    head.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.14), brassMat);
  bridge.position.set(0.45, 0.27, 0);
  head.add(bridge);

  // Articulated long fluffy bunny ears poking through the helmet!
  const buildEar = (side: number) => {
    const pivot = new THREE.Object3D();
    pivot.position.set(-0.06, 0.4, side * 0.2);
    const outer = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.62, 8, 12), furMat);
    outer.position.set(-0.08, 0.34, 0);
    outer.scale.set(0.65, 1.0, 1.0);
    outer.rotation.z = 0.32;
    outer.castShadow = true;
    pivot.add(outer);

    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.46, 6, 10), innerEarMat);
    inner.position.set(-0.045, 0.32, 0);
    inner.scale.set(0.4, 1.0, 0.92);
    inner.rotation.z = 0.32;
    pivot.add(inner);

    pivot.rotation.x = side * 0.18;
    return pivot;
  };
  const earL = buildEar(1);
  const earR = buildEar(-1);
  head.add(earL);
  head.add(earR);

  bunny.add(head);

  // Wrapped scarf neck ring + multi-segment animated trailing scarf!
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 10, 20), scarfMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = 0.56;
  bunny.add(neckRing);

  const scarfSegments: THREE.Object3D[] = [];
  let prevParent: THREE.Object3D = bunny;
  for (let i = 0; i < 4; i++) {
    const segPivot = new THREE.Object3D();
    if (i === 0) {
      segPivot.position.set(-0.28, 0.55, isWaving ? -0.18 : 0.18);
    } else {
      segPivot.position.set(-0.28, 0, 0);
    }
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.24 - i * 0.02),
      scarfMat
    );
    segMesh.position.set(-0.14, 0, 0);
    segMesh.castShadow = true;
    segPivot.add(segMesh);
    prevParent.add(segPivot);
    scarfSegments.push(segPivot);
    prevParent = segPivot;
  }

  // Arms / paws
  const waveArm = new THREE.Group();
  if (isWaving) {
    // Back bunny raises right paw waving cheerfully!
    waveArm.position.set(0.06, 0.42, 0.38);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 6, 10), furMat);
    arm.position.set(0.06, 0.22, 0.12);
    arm.rotation.z = -0.35;
    arm.rotation.x = 0.35;
    waveArm.add(arm);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), snoutMat);
    paw.position.set(0.14, 0.44, 0.22);
    waveArm.add(paw);
    bunny.add(waveArm);
  } else {
    // Front pilot bunny holds the control stick with both paws
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), furMat);
      arm.position.set(0.28, 0.42, side * 0.24);
      arm.rotation.z = -1.15;
      arm.rotation.y = side * 0.3;
      bunny.add(arm);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 10), snoutMat);
      paw.position.set(0.46, 0.48, side * 0.16);
      bunny.add(paw);
    }
  }

  return { bunny, head, earL, earR, waveArm, scarfSegments, eyelids };
}

export function buildBiplane(anisotropy: number): BiplaneHandles {
  const root = new THREE.Group();

  // Pixar-grade glossy materials
  const crimsonPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xc92032,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const creamWingMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7ecd2,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3b14a,
    roughness: 0.24,
    metalness: 0.9,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.38,
    metalness: 0.78,
  });
  const woodPropMat = new THREE.MeshPhysicalMaterial({
    color: 0x733f1f,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.55,
    clearcoat: 1.0,
  });
  const goggleLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ad8ff,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  const leatherTex = createLeatherTexture(anisotropy);
  const leatherMat = new THREE.MeshStandardMaterial({
    map: leatherTex,
    roughness: 0.68,
    metalness: 0.04,
  });

  // 1. Sculpted rounded fuselage (pointing +X)
  const fuseProfile = [
    new THREE.Vector2(0.01, -3.1),
    new THREE.Vector2(0.24, -2.95),
    new THREE.Vector2(0.42, -2.2),
    new THREE.Vector2(0.68, -0.9),
    new THREE.Vector2(0.76, 0.35),
    new THREE.Vector2(0.78, 1.35),
    new THREE.Vector2(0.74, 1.85),
    new THREE.Vector2(0.54, 2.02),
    new THREE.Vector2(0.01, 2.04),
  ];
  const fuseGeo = new THREE.LatheGeometry(fuseProfile, 26);
  fuseGeo.rotateZ(-Math.PI / 2); // now axis runs along X (+X nose!)
  const fuselage = new THREE.Mesh(fuseGeo, crimsonPaintMat);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  root.add(fuselage);

  // Cream racing stripe band along fuselage
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.775, 0.72, 2.2, 24),
    creamWingMat
  );
  stripe.rotation.z = Math.PI / 2;
  stripe.scale.set(1, 1, 1.006);
  stripe.position.x = 0.35;
  root.add(stripe);

  // Brass radial engine cowling ring
  const cowling = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.14, 14, 28),
    brassMat
  );
  cowling.rotation.y = Math.PI / 2;
  cowling.position.x = 1.92;
  cowling.castShadow = true;
  root.add(cowling);

  // Festive holly wreath around engine nose (matching user's artwork!)
  const wreathGroup = new THREE.Group();
  wreathGroup.position.set(2.0, 0, 0);
  wreathGroup.rotation.y = Math.PI / 2;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1d7038, roughness: 0.58 });
  const leafAltMat = new THREE.MeshStandardMaterial({ color: 0x31944c, roughness: 0.54 });
  const berryMat = new THREE.MeshPhysicalMaterial({
    color: 0xd61e2f,
    roughness: 0.18,
    clearcoat: 1.0,
  });
  const wreathBase = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.14, 10, 26), leafMat);
  wreathGroup.add(wreathBase);
  const leafGeo = new THREE.ConeGeometry(0.15, 0.34, 5);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMat : leafAltMat);
    leaf.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.1);
    leaf.rotation.z = a + 0.6;
    wreathGroup.add(leaf);
  }
  const berryGeo = new THREE.SphereGeometry(0.068, 10, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    const b = new THREE.Mesh(berryGeo, berryMat);
    b.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.18);
    wreathGroup.add(b);
  }
  // Red velvet bow at bottom of nose wreath
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xc91a2b, roughness: 0.42 });
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), bowMat);
  bowKnot.position.set(0, -0.76, 0.2);
  wreathGroup.add(bowKnot);
  for (const s of [-1, 1]) {
    const lp = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 8, 14), bowMat);
    lp.position.set(s * 0.21, -0.74, 0.2);
    lp.scale.set(1.15, 0.7, 0.55);
    lp.rotation.z = -s * 0.2;
    wreathGroup.add(lp);
  }
  root.add(wreathGroup);

  // Spinning Mahogany Propeller + soft motion-blur disc
  const propeller = new THREE.Group();
  propeller.position.set(2.26, 0, 0);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 16), brassMat);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.x = 0.14;
  propeller.add(spinner);

  const bladeGeo = new THREE.BoxGeometry(0.08, 2.35, 0.24);
  const blade = new THREE.Mesh(bladeGeo, woodPropMat);
  blade.castShadow = true;
  propeller.add(blade);
  // Tip brass caps
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.25), brassMat);
    tip.position.y = s * 1.02;
    propeller.add(tip);
  }
  root.add(propeller);

  const propBlur = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 1.22, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffe4b8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  propBlur.rotation.y = Math.PI / 2;
  propBlur.position.set(2.24, 0, 0);
  root.add(propBlur);

  // Leather cockpit coamings + windscreens
  for (const cx of [0.35, -0.78]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 10, 22), leatherMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 0.68, 0);
    root.add(rim);

    const screen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.26, 14, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
      glassMat
    );
    screen.position.set(cx + 0.14, 0.84, 0);
    screen.rotation.y = Math.PI / 2;
    screen.rotation.x = 0.28;
    root.add(screen);
  }

  // Twin Wings (rounded wingtips using scaled capsules/extruded look)
  const wingGeo = new THREE.BoxGeometry(1.48, 0.14, 7.6);
  const topWing = new THREE.Mesh(wingGeo, creamWingMat);
  topWing.position.set(0.48, 1.22, 0);
  topWing.castShadow = true;
  topWing.receiveShadow = true;
  root.add(topWing);

  // Crimson rounded wingtips
  const tipGeo = new THREE.CylinderGeometry(0.74, 0.74, 0.14, 18);
  for (const s of [-1, 1]) {
    const tTip = new THREE.Mesh(tipGeo, crimsonPaintMat);
    tTip.position.set(0.48, 1.22, s * 3.8);
    root.add(tTip);
  }

  // Lower wing
  const botWing = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.13, 6.7), creamWingMat);
  botWing.position.set(0.28, -0.58, 0);
  botWing.castShadow = true;
  botWing.receiveShadow = true;
  root.add(botWing);
  const bTipGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.13, 18);
  for (const s of [-1, 1]) {
    const bTip = new THREE.Mesh(bTipGeo, crimsonPaintMat);
    bTip.position.set(0.28, -0.58, s * 3.35);
    root.add(bTip);
  }

  // Center crimson stripe accent on upper wing
  const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.155, 0.9), crimsonPaintMat);
  wingAccent.position.set(0.48, 1.22, 0);
  root.add(wingAccent);

  // Wing struts
  const strutGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.85, 8);
  for (const sz of [-2.45, -1.15, 1.15, 2.45]) {
    const s1 = new THREE.Mesh(strutGeo, brassMat);
    s1.position.set(0.72, 0.32, sz);
    s1.rotation.z = -0.1;
    s1.castShadow = true;
    root.add(s1);

    const s2 = new THREE.Mesh(strutGeo, brassMat);
    s2.position.set(0.04, 0.32, sz);
    s2.rotation.z = -0.1;
    root.add(s2);
  }

  // Tailplane & vertical rudder
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 2.9), creamWingMat);
  hTail.position.set(-2.65, 0.18, 0);
  hTail.castShadow = true;
  root.add(hTail);

  const vFinShape = new THREE.Shape();
  vFinShape.moveTo(0, 0);
  vFinShape.quadraticCurveTo(0.35, 1.15, -0.65, 1.32);
  vFinShape.quadraticCurveTo(-1.15, 1.1, -1.0, 0);
  vFinShape.closePath();
  const vFinGeo = new THREE.ExtrudeGeometry(vFinShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 3,
  });
  vFinGeo.translate(0, 0, -0.05);
  const vFin = new THREE.Mesh(vFinGeo, crimsonPaintMat);
  vFin.position.set(-2.3, 0.18, 0);
  vFin.castShadow = true;
  root.add(vFin);

  // Landing gear + rubber wheels + brass hubs
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.88 });
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.05, 8), steelMat);
    leg.position.set(0.95, -0.95, side * 0.72);
    leg.rotation.x = side * 0.28;
    leg.rotation.z = -0.22;
    root.add(leg);

    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 10, 18), tireMat);
    tire.position.set(1.05, -1.42, side * 0.88);
    tire.castShadow = true;
    root.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14), brassMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(1.05, -1.42, side * 0.88);
    root.add(hub);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 8), steelMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(1.05, -1.42, 0);
  root.add(axle);

  // Draped Festive Twinkling Christmas Lights along BOTH wings!
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x1c3824, roughness: 0.8 });
  const lightColors = [0xff4b5c, 0xffd252, 0x3ce07c, 0x61c8ff];
  const stringLights: BiplaneHandles['stringLights'] = [];
  const bulbGeo = new THREE.SphereGeometry(0.092, 10, 10);

  const addLightString = (yBase: number, xOffset: number, halfSpan: number, count: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const z = THREE.MathUtils.lerp(-halfSpan, halfSpan, t);
      const sag = Math.abs(Math.sin(t * Math.PI * 4)) * -0.18;
      pts.push(new THREE.Vector3(xOffset, yBase + sag, z));
    }
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 5, false),
      wireMat
    );
    root.add(wire);

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const z = THREE.MathUtils.lerp(-halfSpan + 0.15, halfSpan - 0.15, t);
      const sag = Math.abs(Math.sin(t * Math.PI * 4)) * -0.18;
      const colorHex = lightColors[i % lightColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(xOffset, yBase + sag - 0.08, z);
      root.add(bulb);
      stringLights.push({ mesh: bulb, mat, phase: i * 0.7 + yBase * 1.3, baseHex: colorHex });
    }
  };

  addLightString(1.18, 1.24, 3.65, 14);
  addLightString(-0.62, 0.96, 3.25, 12);

  // Two Pixar-style Bunny Aviators!
  const pilotScarfTex = createScarfTexture(anisotropy, '#c81e32', '#fff4dc', '#f0b842');
  const coPilotScarfTex = createScarfTexture(anisotropy, '#1e7844', '#fff4dc', '#e8b642');

  const pilot = buildBunnyAviator(0xe9d8c3, 0xf2b5bc, pilotScarfTex, leatherMat, brassMat, goggleLensMat, false);
  pilot.bunny.position.set(0.32, 0.42, 0);
  root.add(pilot.bunny);

  const coPilot = buildBunnyAviator(0xdcc3a6, 0xf0aeb8, coPilotScarfTex, leatherMat, brassMat, goggleLensMat, true);
  coPilot.bunny.position.set(-0.8, 0.42, 0);
  root.add(coPilot.bunny);

  return {
    root,
    propeller,
    propBlur,
    pilotEarL: pilot.earL,
    pilotEarR: pilot.earR,
    coPilotEarL: coPilot.earL,
    coPilotEarR: coPilot.earR,
    pilotHead: pilot.head,
    coPilotHead: coPilot.head,
    coPilotWaveArm: coPilot.waveArm,
    pilotScarfSegments: pilot.scarfSegments,
    coPilotScarfSegments: coPilot.scarfSegments,
    pilotEyelids: pilot.eyelids,
    coPilotEyelids: coPilot.eyelids,
    stringLights,
  };
}

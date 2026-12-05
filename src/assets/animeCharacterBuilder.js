import * as THREE from 'three';

/**
 * Generates a smooth 4-band anime film cel-shading gradient map for MeshToonMaterial
 * so skin, hair, and wet cloth render with crisp anime cinema shadow transitions.
 */
export function createAnimeGradientMap() {
  const data = new Uint8Array([
    82, 82, 92, 255,
    145, 148, 160, 255,
    218, 220, 228, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-DPI expressive anime eye texture (sclera, layered iris gradient,
 * deep pupil, upper lash line, and twin film catchlights).
 */
export function createAnimeEyeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Soft warm sclera
  ctx.fillStyle = '#f6f7fb';
  ctx.fillRect(0, 0, 512, 512);

  // Top eyelid ambient shadow across upper sclera
  const scleraShade = ctx.createLinearGradient(0, 60, 0, 260);
  scleraShade.addColorStop(0, 'rgba(130, 145, 175, 0.55)');
  scleraShade.addColorStop(1, 'rgba(246, 247, 251, 0)');
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, 512, 280);

  // Almond-shaped iris (slightly tall for anime film proportions)
  ctx.save();
  ctx.translate(256, 265);
  ctx.scale(1.0, 1.18);

  const irisGrad = ctx.createRadialGradient(0, 15, 24, 0, 0, 128);
  irisGrad.addColorStop(0, '#101524');
  irisGrad.addColorStop(0.32, '#1f2b48');
  irisGrad.addColorStop(0.68, '#3b527a');
  irisGrad.addColorStop(0.9, '#627ea8');
  irisGrad.addColorStop(1, '#1a2234');

  ctx.beginPath();
  ctx.arc(0, 0, 126, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Lower luminous iris crescent (signature anime film detail)
  const lowerGlow = ctx.createRadialGradient(0, 58, 8, 0, 58, 72);
  lowerGlow.addColorStop(0, 'rgba(155, 198, 245, 0.85)');
  lowerGlow.addColorStop(1, 'rgba(155, 198, 245, 0)');
  ctx.fillStyle = lowerGlow;
  ctx.beginPath();
  ctx.arc(0, 58, 72, 0, Math.PI * 2);
  ctx.fill();

  // Crisp pupil
  ctx.beginPath();
  ctx.arc(0, -6, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.restore();

  // Dark upper lash arch
  ctx.strokeStyle = '#141720';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 210);
  ctx.quadraticCurveTo(256, 118, 448, 210);
  ctx.stroke();

  // Subtle lower lid rim
  ctx.strokeStyle = 'rgba(110, 82, 74, 0.5)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(118, 386);
  ctx.quadraticCurveTo(256, 412, 394, 386);
  ctx.stroke();

  // Primary & secondary bright anime eye catchlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.ellipse(202, 206, 26, 20, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(312, 314, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates subtle woven waterproof fabric + rain-sheen texture for the rescue jacket.
 */
export function createRainJacketTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b314b';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical storm seam / fold shading
  for (let x = 0; x < 256; x += 32) {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.03)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 32, 256);
  }

  // Fine ripstop weave
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Builds a sculpted human-like anime head BufferGeometry (cranial dome, temples,
 * sculpted cheekbones, tapered anime jawline/chin, orbital eye recesses, and subtle nose).
 */
export function createSculptedAnimeHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.112, 64, 48);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // Normalize y in [-0.112, +0.112] -> [-1, 1]
    const ny = v.y / 0.112;
    const nz = v.z / 0.112;
    const nx = v.x / 0.112;

    // Elongate head slightly vertically (human proportions, not wide ball)
    v.y *= 1.14;
    // Slightly narrower width, deeper front-to-back skull
    v.x *= 0.86;
    v.z *= 0.94;

    // Taper lower face into realistic anime jawline and chin
    if (ny < 0.05) {
      const jawT = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
      const jawNarrow = 1 - jawT * 0.48;
      v.x *= jawNarrow;
      if (nz > 0) {
        // Pull chin forward slightly while tapering sides
        v.z *= 1 - jawT * 0.16;
        v.y -= jawT * jawT * 0.014;
      } else {
        // Taper back of jaw / neck transition
        v.z *= 1 - jawT * 0.34;
      }
    }

    // Flatten front face plane slightly and sculpt subtle brow + cheekbones
    if (nz > 0.35) {
      const frontT = THREE.MathUtils.clamp((nz - 0.35) / 0.65, 0, 1);
      // Gentle eye socket recess around y in [-0.08, 0.18], |x| in [0.16, 0.58]
      const eyeY = Math.exp(-Math.pow((ny - 0.02) / 0.2, 2));
      const eyeX = Math.exp(-Math.pow((Math.abs(nx) - 0.35) / 0.22, 2));
      v.z -= frontT * eyeY * eyeX * 0.011;

      // Subtle anime nose bridge and tip at center line
      const centerX = Math.exp(-Math.pow(nx / 0.11, 2));
      const noseY = Math.exp(-Math.pow((ny + 0.18) / 0.16, 2));
      v.z += frontT * centerX * noseY * 0.018;

      // Gentle brow ridge
      const browY = Math.exp(-Math.pow((ny - 0.22) / 0.1, 2));
      v.z += frontT * browY * 0.005;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a contoured human torso jacket BufferGeometry with realistic shoulder breadth,
 * ribcage volume, waist taper, and lower parka flare.
 */
export function createSculptedTorsoGeometry() {
  const geo = new THREE.CylinderGeometry(0.165, 0.17, 0.52, 28, 18);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = (v.y + 0.26) / 0.52; // 0 = hem, 1 = shoulders

    // Human silhouette profile: flared hem -> trim waist -> broad chest/shoulders
    let widthScale = 1.0;
    let depthScale = 0.66;
    if (t > 0.68) {
      // Shoulder slope up to neck base
      const st = (t - 0.68) / 0.32;
      widthScale = THREE.MathUtils.lerp(1.18, 0.72, st * st);
      depthScale = THREE.MathUtils.lerp(0.7, 0.54, st);
    } else if (t > 0.28) {
      // Waist to chest expand
      const ct = (t - 0.28) / 0.4;
      widthScale = THREE.MathUtils.lerp(0.88, 1.18, ct);
      depthScale = THREE.MathUtils.lerp(0.62, 0.72, ct);
    } else {
      // Hip flare
      const ht = t / 0.28;
      widthScale = THREE.MathUtils.lerp(1.02, 0.88, ht);
      depthScale = THREE.MathUtils.lerp(0.68, 0.62, ht);
    }

    // Subtle fabric vertical folds
    const angle = Math.atan2(v.z, v.x);
    const fold = Math.sin(angle * 7.0 + t * 5.0) * 0.004;

    v.x = v.x * widthScale + Math.cos(angle) * fold;
    v.z = v.z * depthScale + Math.sin(angle) * fold;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single tapered curved hair strand along a 3D CatmullRomCurve3 spline.
 * Much finer and more organic than spheres or cones.
 */
export function createHairStrandGeometry(points, baseRadius = 0.022, tipScale = 0.12) {
  const curve = new THREE.CatmullRomCurve3(points);
  const tubularSegments = 16;
  const radialSegments = 7;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    // Taper smoothly toward tip and flatten slightly for ribbon-like anime locks
    const taper = Math.sin(Math.min(t * 2.2, 1) * Math.PI * 0.5) * THREE.MathUtils.lerp(1.0, tipScale, Math.pow(t, 1.25));
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      if (idx >= pos.count) continue;
      v.fromBufferAttribute(pos, idx);
      v.sub(center);
      v.x *= taper * 1.15;
      v.y *= taper;
      v.z *= taper * 0.72;
      v.add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

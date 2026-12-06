import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { soundEngine } from '../audio/soundEngine';

const WATER_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Directional flood current flowing along +Z with turbulent cross-waves
    float flow = uTime * 2.4;
    float w1 = sin(pos.x * 0.9 + pos.y * 0.65 - flow) * 0.032;
    float w2 = cos(pos.y * 1.45 - flow * 1.25 + pos.x * 0.4) * 0.025;
    float w3 = sin((pos.x * 2.4 - pos.y * 2.1) + uTime * 3.8) * 0.012;
    pos.z += w1 + w2 + w3;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLightning;
  uniform vec3 uStreetLightPos;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    // Moving flood current normal perturbation
    float flow = uTime * 1.8;
    float nx = cos(vWorldPos.x * 1.9 + vWorldPos.z * 0.9 - flow) * 0.09
             + sin(vWorldPos.z * 3.1 - uTime * 3.4) * 0.05;
    float nz = sin(vWorldPos.z * 2.2 - flow * 1.3) * 0.09
             + cos(vWorldPos.x * 2.8 + uTime * 2.9) * 0.05;

    // Raindrop ring impacts
    vec2 cell = floor(vWorldPos.xz * 2.3);
    vec2 local = fract(vWorldPos.xz * 2.3) - 0.5;
    float rnd = hash(cell);
    float ringPhase = fract(uTime * 1.4 + rnd);
    float dist = length(local);
    float ring = smoothstep(0.048, 0.0, abs(dist - ringPhase * 0.44)) * (1.0 - ringPhase);

    // Subtle turbulent foam streaks moving in +Z direction
    float streak = noise(vec2(vWorldPos.x * 1.6, vWorldPos.z * 0.45 - uTime * 1.1));
    float foam = smoothstep(0.74, 0.95, streak) * 0.16;

    // Extra wake foam around the elevated survivor island (center ~ [0.2, 0.5])
    float islandDist = length((vWorldPos.xz - vec2(0.2, 0.5)) * vec2(0.55, 0.4));
    float islandWake = smoothstep(1.35, 0.95, islandDist) * smoothstep(0.7, 1.0, islandDist) * 0.25;

    vec3 normal = normalize(vec3(nx + ring * 0.14, 1.0, nz + ring * 0.14));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.1);

    // Muddy urban floodwater color + storm sky reflection
    vec3 murkyWater = vec3(0.036, 0.068, 0.094);
    vec3 skyReflect = mix(vec3(0.09, 0.17, 0.28), vec3(0.58, 0.76, 0.96), uLightning * 0.85);
    vec3 col = mix(murkyWater, skyReflect, clamp(fresnel * 0.85 + 0.14, 0.0, 1.0));

    // Warm sodium streetlight reflection path
    vec3 lightDir = normalize(uStreetLightPos - vWorldPos);
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 36.0);
    float lightDist = length(uStreetLightPos.xz - vWorldPos.xz);
    float atten = 1.0 / (1.0 + lightDist * lightDist * 0.028);
    col += vec3(1.0, 0.68, 0.28) * spec * atten * 2.4;
    col += vec3(0.45, 0.28, 0.12) * atten * 0.42;

    // Cyan HUB_A water reflection hint
    float hubDist = length(vec2(7.2, -9.8) - vWorldPos.xz);
    col += vec3(0.18, 0.65, 0.92) * (1.0 / (1.0 + hubDist * hubDist * 0.09)) * 0.45;

    // Rain rings + foam streaks
    col += vec3(0.42, 0.62, 0.82) * (ring * 0.2 + foam + islandWake);

    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(16.0, 64.0, camDist);
    vec3 fogColor = mix(vec3(0.038, 0.066, 0.115), vec3(0.24, 0.34, 0.48), uLightning * 0.7);
    col = mix(col, fogColor, fogFactor);

    gl_FragColor = vec4(col, 0.93);
  }
`;

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLightning;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 horizon = vec3(0.055, 0.095, 0.16);
    vec3 zenith = vec3(0.015, 0.028, 0.058);
    vec3 baseSky = mix(horizon, zenith, pow(h, 0.65));

    vec2 cloudUv = vDir.xz / (h + 0.16) * 1.45 + vec2(uTime * 0.025, uTime * 0.014);
    float clouds = noise(cloudUv * 2.2) * 0.6 + noise(cloudUv * 4.8) * 0.4;
    vec3 cloudCol = mix(vec3(0.028, 0.048, 0.085), vec3(0.11, 0.18, 0.28), clouds);
    baseSky = mix(baseSky, cloudCol, smoothstep(0.02, 0.46, h) * 0.78);

    baseSky += vec3(0.48, 0.66, 0.96) * uLightning * smoothstep(0.15, 0.75, clouds) * 0.85;
    gl_FragColor = vec4(baseSky, 1.0);
  }
`;

function FloodedBuilding({ position, size, windowsLit = [], awningColor = '#283548' }) {
  const [w, h, d] = size;
  const rows = Math.max(2, Math.floor(h / 2.2));
  const cols = Math.max(2, Math.floor(w / 1.8));

  return (
    <group position={position}>
      {/* Main building body extending below floodwater */}
      <mesh position={[0, h / 2 - 0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#1f2734" roughness={0.86} />
      </mesh>
      {/* Damp floodwater watermark band near ground floor */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[w + 0.04, 1.2, d + 0.04]} />
        <meshStandardMaterial color="#121822" roughness={0.35} />
      </mesh>
      {/* Ground-floor awning half-submerged */}
      <mesh position={[0, 1.55, d / 2 + 0.36]} rotation={[0.16, 0, 0]} castShadow>
        <boxGeometry args={[w * 0.85, 0.1, 0.8]} />
        <meshStandardMaterial color={awningColor} roughness={0.5} />
      </mesh>
      {/* Rooftop parapet & AC unit */}
      <mesh position={[0, h - 0.52, 0]}>
        <boxGeometry args={[w + 0.2, 0.24, d + 0.2]} />
        <meshStandardMaterial color="#2a3444" roughness={0.75} />
      </mesh>
      <mesh position={[w * 0.2, h - 0.18, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.8]} />
        <meshStandardMaterial color="#384354" roughness={0.6} />
      </mesh>
      {/* Recessed Window Grid (clear of damp band to avoid Z-fighting) */}
      {Array.from({ length: rows - 1 }).map((_, rIdx) => {
        const y = 2.5 + rIdx * 2.0;
        return Array.from({ length: cols }).map((__, cIdx) => {
          const x = (cIdx - (cols - 1) / 2) * 1.5;
          const lit = windowsLit.includes(`${rIdx}-${cIdx}`);
          return (
            <mesh key={`${rIdx}-${cIdx}`} position={[x, y, d / 2 + 0.038]}>
              <planeGeometry args={[0.78, 1.05]} />
              <meshStandardMaterial
                color={lit ? '#ffd38c' : '#0f1622'}
                emissive={lit ? '#ff9f3c' : '#000000'}
                emissiveIntensity={lit ? 1.55 : 0}
                roughness={0.2}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
          );
        });
      })}
    </group>
  );
}

function SubmergedVehicle({ position, rotation, color = '#3c4d63', hazardOn = true }) {
  const hazardRef = useRef();
  useFrame((state) => {
    if (hazardRef.current && hazardOn) {
      const blink = Math.sin(state.clock.elapsedTime * 5.2) > 0.15 ? 2.4 : 0.1;
      hazardRef.current.emissiveIntensity = blink;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Car lower chassis */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.82, 0.56, 4.1]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.45} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 0.76, -0.15]} castShadow>
        <boxGeometry args={[1.56, 0.5, 2.15]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.45} />
      </mesh>
      {/* Windshield & dark windows */}
      <mesh position={[0, 0.77, 0.93]}>
        <planeGeometry args={[1.42, 0.42]} />
        <meshStandardMaterial color="#0b121c" roughness={0.12} metalness={0.6} />
      </mesh>
      {/* Dim underwater headlights */}
      <mesh position={[-0.64, 0.3, 2.06]}>
        <boxGeometry args={[0.32, 0.14, 0.04]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.64, 0.3, 2.06]}>
        <boxGeometry args={[0.32, 0.14, 0.04]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.6} />
      </mesh>
      {/* Blinking amber hazard indicator */}
      <mesh position={[0.72, 0.36, -2.06]}>
        <boxGeometry args={[0.24, 0.12, 0.04]} />
        <meshStandardMaterial
          ref={hazardRef}
          color="#ffb74d"
          emissive="#ff9100"
          emissiveIntensity={1.5}
        />
      </mesh>
    </group>
  );
}

export function FloodEnvironment({ children }) {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const currentScene = useSimulationStore((s) => s.currentScene);

  const lightningLightRef = useRef();
  const streetLightRef = useRef();
  const hubBeaconRef = useRef();
  const waterMeshRef = useRef();
  const debris1Ref = useRef();
  const debris2Ref = useRef();
  const debris3Ref = useRef();
  const tree1Ref = useRef();
  const tree2Ref = useRef();
  const rainRef = useRef();
  const splashRef = useRef();

  const lightningState = useRef({ intensity: 0, nextFlash: 4.5 });

  const waterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLightning: { value: 0 },
      uStreetLightPos: { value: new THREE.Vector3(-4.2, 4.8, -2.2) },
    }),
    [],
  );

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLightning: { value: 0 },
    }),
    [],
  );

  const RAIN_COUNT = 1800;
  const rainData = useMemo(() => {
    const arr = new Float32Array(RAIN_COUNT * 4);
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr[i * 4 + 0] = (Math.random() - 0.5) * 38;
      arr[i * 4 + 1] = Math.random() * 15;
      arr[i * 4 + 2] = (Math.random() - 0.5) * 42 - 4;
      arr[i * 4 + 3] = 15 + Math.random() * 8;
    }
    return arr;
  }, []);

  const SPLASH_COUNT = 100;
  const splashData = useMemo(() => {
    const arr = new Float32Array(SPLASH_COUNT * 3);
    for (let i = 0; i < SPLASH_COUNT; i++) {
      arr[i * 3 + 0] = (Math.random() - 0.5) * 24;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 26 - 3;
      arr[i * 3 + 2] = Math.random();
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const dt = isPlaying ? Math.min(delta, 0.05) : 0;
    const t = state.clock.elapsedTime;

    waterUniforms.uTime.value += dt;
    skyUniforms.uTime.value += dt;

    // Floodwater rises visibly around the elevated survivor causeway island (island top is y=0.28)
    const st = useSimulationStore.getState();
    const riseProgress = st.currentScene === 1 ? Math.min(st.sceneTime / 32, 1) : 1;
    const waterY = THREE.MathUtils.lerp(0.02, 0.17, riseProgress);
    if (waterMeshRef.current) {
      waterMeshRef.current.position.y = waterY;
    }

    if (isPlaying) {
      const ls = lightningState.current;
      ls.nextFlash -= dt;
      if (ls.nextFlash <= 0) {
        ls.intensity = 1.0;
        ls.nextFlash = 8.5 + Math.random() * 6.0;
        soundEngine.playThunder();
      } else {
        ls.intensity = Math.max(0, ls.intensity - dt * 3.8);
      }
      const flashVal = ls.intensity > 0.55 && ls.intensity < 0.72 ? ls.intensity * 0.45 : ls.intensity;
      waterUniforms.uLightning.value = flashVal;
      skyUniforms.uLightning.value = flashVal;
      if (lightningLightRef.current) {
        lightningLightRef.current.intensity = flashVal * 5.2;
      }
    }

    // Smooth atmospheric streetlight glow (no harsh strobing flicker)
    if (streetLightRef.current) {
      streetLightRef.current.intensity = 17.5 + Math.sin(t * 2.2) * 0.8;
    }

    if (hubBeaconRef.current) {
      hubBeaconRef.current.intensity = 4.8 * (0.65 + 0.35 * Math.sin(t * 3.4));
    }

    // Bobbing flood debris
    if (debris1Ref.current) {
      debris1Ref.current.position.y = waterY + 0.02 + Math.sin(t * 2.1) * 0.022;
      debris1Ref.current.rotation.z = Math.sin(t * 1.5) * 0.08;
    }
    if (debris2Ref.current) {
      debris2Ref.current.position.y = waterY + 0.015 + Math.cos(t * 1.7) * 0.02;
      debris2Ref.current.rotation.x = Math.cos(t * 1.3) * 0.07;
    }
    if (debris3Ref.current) {
      debris3Ref.current.position.y = waterY + 0.03 + Math.sin(t * 1.9 + 1.2) * 0.024;
      debris3Ref.current.rotation.z = Math.cos(t * 1.6) * 0.06;
    }

    if (tree1Ref.current) {
      tree1Ref.current.rotation.z = Math.sin(t * 2.2) * 0.055 + 0.03;
    }
    if (tree2Ref.current) {
      tree2Ref.current.rotation.z = Math.sin(t * 1.8 + 1.1) * 0.05 + 0.03;
    }

    if (rainRef.current) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 4;
        if (isPlaying) {
          rainData[idx + 1] -= rainData[idx + 3] * dt;
          rainData[idx + 0] -= 2.6 * dt;
          if (rainData[idx + 1] < waterY) {
            rainData[idx + 1] = 13 + Math.random() * 3;
            rainData[idx + 0] = (Math.random() - 0.5) * 38;
          }
        }
        dummy.position.set(rainData[idx + 0], rainData[idx + 1], rainData[idx + 2]);
        dummy.rotation.set(0, 0, -0.18);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    if (splashRef.current) {
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const idx = i * 3;
        if (isPlaying) {
          splashData[idx + 2] += dt * 1.9;
          if (splashData[idx + 2] >= 1) {
            splashData[idx + 2] = 0;
            splashData[idx + 0] = (Math.random() - 0.5) * 24;
            splashData[idx + 1] = (Math.random() - 0.5) * 26 - 3;
          }
        }
        const p = splashData[idx + 2];
        const scale = 0.08 + p * 0.42;
        dummy.position.set(splashData[idx + 0], waterY + 0.058, splashData[idx + 1]);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(scale, scale, 1);
        dummy.updateMatrix();
        splashRef.current.setMatrixAt(i, dummy.matrix);
      }
      splashRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const showFloodWorld = currentScene <= 3 || currentScene >= 7;

  if (!showFloodWorld) return null;

  return (
    <group>
      <fogExp2 attach="fog" args={['#091321', 0.028]} />

      {/* Storm Sky Dome */}
      <mesh scale={[95, 95, 95]}>
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
        />
      </mesh>

      {/* Atmospheric Key, Rim, and Lightning Lights */}
      <ambientLight intensity={0.48} color="#587aa6" />
      <hemisphereLight args={['#5278a8', '#152030', 0.72]} />
      <directionalLight
        position={[10, 15, 9]}
        intensity={1.2}
        color="#87b8f2"
        castShadow
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <directionalLight position={[-6, 5, -10]} intensity={1.45} color="#54a8ff" />
      <directionalLight ref={lightningLightRef} position={[-12, 24, -16]} intensity={0} color="#cfe3ff" />

      {/* Submerged Asphalt Street Below Floodwater */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, -6]} receiveShadow>
        <planeGeometry args={[12.5, 70]} />
        <meshStandardMaterial color="#181f29" roughness={0.35} metalness={0.22} />
      </mesh>

      {/* Elevated Safe Concrete Causeway Island where Character is Stranded (top at y = 0.28) */}
      <group position={[0.2, 0, 0.7]}>
        <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.9, 0.48, 3.8]} />
          <meshStandardMaterial color="#252c36" roughness={0.84} metalness={0.05} />
        </mesh>
        {/* Concrete curb edge */}
        <mesh position={[0, 0.25, -1.85]} receiveShadow>
          <boxGeometry args={[2.96, 0.1, 0.16]} />
          <meshStandardMaterial color="#374150" roughness={0.86} />
        </mesh>
        {/* Damaged / bent safety guardrail at island edge */}
        <mesh position={[-0.7, 0.62, -1.78]} rotation={[0.14, 0.08, -0.09]} castShadow>
          <boxGeometry args={[1.35, 0.08, 0.06]} />
          <meshStandardMaterial color="#d49a35" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[-1.25, 0.42, -1.78]}>
          <cylinderGeometry args={[0.03, 0.03, 0.42, 8]} />
          <meshStandardMaterial color="#586375" metalness={0.6} />
        </mesh>
        <mesh position={[-0.1, 0.44, -1.78]}>
          <cylinderGeometry args={[0.03, 0.03, 0.45, 8]} />
          <meshStandardMaterial color="#586375" metalness={0.6} />
        </mesh>
      </group>

      {/* Rushing GLSL Floodwater Plane */}
      <mesh ref={waterMeshRef} renderOrder={1} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, -6]}>
        <planeGeometry args={[84, 84, 110, 110]} />
        <shaderMaterial
          transparent
          uniforms={waterUniforms}
          vertexShader={WATER_VERTEX}
          fragmentShader={WATER_FRAGMENT}
        />
      </mesh>

      {/* Partially Submerged Flooded Town Buildings */}
      <FloodedBuilding position={[-8.8, 0, -2.5]} size={[5.5, 9.5, 6.2]} windowsLit={['0-1', '1-0', '2-2']} awningColor="#3b262a" />
      <FloodedBuilding position={[-9.2, 0, -11.5]} size={[6.0, 12.0, 6.5]} windowsLit={['1-1', '2-0', '3-2']} awningColor="#213547" />
      <FloodedBuilding position={[9.4, 0, -1.5]} size={[5.6, 10.5, 6.2]} windowsLit={['0-0', '2-1']} awningColor="#2e3b2e" />
      <FloodedBuilding position={[11.2, 0, -14.5]} size={[6.2, 13.5, 6.8]} windowsLit={['1-2', '3-0']} awningColor="#352e45" />
      <FloodedBuilding position={[-3.2, 0, -26.5]} size={[8.2, 14.0, 6.5]} windowsLit={['2-1', '3-3']} />

      {/* Partially Submerged Vehicles in Floodwater */}
      <SubmergedVehicle
        position={[-2.9, -0.06, -4.5]}
        rotation={[0.09, 0.42, -0.07]}
        color="#3b4c63"
        hazardOn
      />
      <SubmergedVehicle
        position={[3.6, -0.1, -14.0]}
        rotation={[-0.06, -0.55, 0.08]}
        color="#667382"
        hazardOn={false}
      />

      {/* Flickering Amber Sodium Streetlight */}
      <group position={[-4.2, 0, -2.2]}>
        <mesh position={[0, 2.6, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.115, 5.4, 10]} />
          <meshStandardMaterial color="#2b333f" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[0.55, 5.15, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.045, 0.055, 1.3, 8]} />
          <meshStandardMaterial color="#2b333f" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[1.05, 4.98, 0]}>
          <boxGeometry args={[0.44, 0.12, 0.24]} />
          <meshStandardMaterial color="#ffd18a" emissive="#ff9f38" emissiveIntensity={3.4} />
        </mesh>
        <pointLight
          ref={streetLightRef}
          position={[1.05, 4.7, 0]}
          color="#ffa94d"
          intensity={18.0}
          distance={24}
          decay={1.7}
          castShadow
        />
      </group>

      {/* Damaged Submerged Road Barriers blocking forward travel */}
      <group position={[-0.7, 0.02, -6.2]} rotation={[0, 0.24, -0.06]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.72, 0.44]} />
          <meshStandardMaterial color="#48515e" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.14, 0.23]}>
          <boxGeometry args={[1.9, 0.18, 0.02]} />
          <meshStandardMaterial color="#c9433b" roughness={0.5} />
        </mesh>
      </group>
      <group position={[1.6, -0.04, -7.2]} rotation={[0, -0.32, 0.08]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.68, 0.44]} />
          <meshStandardMaterial color="#424a56" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.14, 0.23]}>
          <boxGeometry args={[1.8, 0.16, 0.02]} />
          <meshStandardMaterial color="#d8a238" roughness={0.5} />
        </mesh>
      </group>

      {/* Outage Cellular Telecom Tower (offline/dark) */}
      <group position={[-11.5, 0, -23.5]}>
        <mesh position={[0, 6.8, 0]}>
          <cylinderGeometry args={[0.14, 0.5, 13.6, 6]} />
          <meshStandardMaterial color="#18202c" roughness={0.7} metalness={0.5} />
        </mesh>
        <mesh position={[0, 12.0, 0]}>
          <boxGeometry args={[2.0, 0.2, 2.0]} />
          <meshStandardMaterial color="#1e2736" />
        </mesh>
        <mesh position={[0, 13.6, 0]}>
          <sphereGeometry args={[0.15, 10, 10]} />
          <meshStandardMaterial color="#38181c" emissive="#4a0f14" emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* Elevated iTantra Edge Hub Platform (HUB_A) across flooded street */}
      <group position={[7.2, 0.35, -9.8]} rotation={[0, -0.42, 0]}>
        {/* Concrete elevated utility plinth above floodline */}
        <mesh position={[0, -0.3, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.55, 1.95, 1.2, 10]} />
          <meshStandardMaterial color="#2a3340" roughness={0.85} />
        </mesh>
        {/* Main steel mast */}
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.11, 3.6, 10]} />
          <meshStandardMaterial color="#3c485b" metalness={0.72} roughness={0.32} />
        </mesh>
        {/* Distant beacon light for Scene 1 & 2 orientation */}
        <pointLight ref={hubBeaconRef} position={[0, 2.2, 0.55]} color="#56ccf2" intensity={4.5} distance={12} />

        {/* Phase 2 Detailed Hardware Hub Enclosure & Components mount cleanly here */}
        {children}
      </group>

      {/* Wind-swaying trees */}
      <group ref={tree1Ref} position={[-6.0, 0.05, -8.5]}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 3.6, 7]} />
          <meshStandardMaterial color="#211c19" roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.9, 0]} castShadow>
          <coneGeometry args={[1.45, 2.7, 7]} />
          <meshStandardMaterial color="#12211e" roughness={0.9} />
        </mesh>
      </group>
      <group ref={tree2Ref} position={[6.1, 0.05, -4.4]}>
        <mesh position={[0, 1.6, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.22, 3.2, 7]} />
          <meshStandardMaterial color="#211c19" roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.5, 0]} castShadow>
          <coneGeometry args={[1.25, 2.4, 7]} />
          <meshStandardMaterial color="#11201d" roughness={0.9} />
        </mesh>
      </group>

      {/* Floating Debris */}
      <mesh ref={debris1Ref} position={[2.2, 0.1, -2.5]} rotation={[0, 0.6, 0]}>
        <boxGeometry args={[1.05, 0.055, 0.24]} />
        <meshStandardMaterial color="#3f3125" roughness={0.9} />
      </mesh>
      <mesh ref={debris2Ref} position={[-2.2, 0.1, -1.6]} rotation={[0, -0.45, 0]}>
        <boxGeometry args={[0.85, 0.05, 0.2]} />
        <meshStandardMaterial color="#352a21" roughness={0.9} />
      </mesh>
      <mesh ref={debris3Ref} position={[1.4, 0.1, -5.0]} rotation={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 1.2, 6]} />
        <meshStandardMaterial color="#3c2f24" roughness={0.9} />
      </mesh>

      {/* Rain Streaks & Water Splashes */}
      <instancedMesh ref={rainRef} renderOrder={2} args={[null, null, RAIN_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.0055, 0.0055, 0.65, 4]} />
        <meshBasicMaterial color="#9cc5f0" transparent opacity={0.36} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={splashRef} renderOrder={3} args={[null, null, SPLASH_COUNT]} frustumCulled={false}>
        <ringGeometry args={[0.76, 1.0, 16]} />
        <meshBasicMaterial
          color="#9cd0ff"
          transparent
          opacity={0.26}
          side={THREE.DoubleSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </instancedMesh>
    </group>
  );
}

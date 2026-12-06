import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { SIMULATED_SATELLITES, SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
    vec3 glow = vec3(0.24, 0.62, 1.0) * clamp(rim, 0.0, 1.0) * 1.15;
    gl_FragColor = vec4(glow, clamp(rim * 0.9, 0.0, 0.82));
  }
`;

function createEarthTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1024;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d');

  // Deep ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, '#0c2340');
  ocean.addColorStop(0.5, '#0a335c');
  ocean.addColorStop(1, '#0c2340');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  // Stylized landmass polygons (Eurasia, India, Africa, Americas, Australia)
  ctx.fillStyle = '#254a3a';
  const continents = [
    // Eurasia + India
    [[510, 95], [760, 88], [860, 145], [820, 225], [730, 240], [690, 295], [645, 250], [575, 230], [520, 175]],
    // Africa
    [[470, 200], [565, 210], [600, 290], [565, 385], [505, 380], [465, 285]],
    // North America
    [[120, 95], [295, 92], [320, 175], [240, 235], [175, 210]],
    // South America
    [[245, 255], [335, 275], [315, 415], [260, 425], [235, 325]],
    // Australia
    [[765, 320], [875, 325], [885, 395], [780, 395]],
  ];
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  });

  // Highland mountain shading
  ctx.fillStyle = 'rgba(130, 120, 90, 0.38)';
  ctx.beginPath();
  ctx.ellipse(685, 195, 55, 24, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Polar ice caps
  ctx.fillStyle = '#d8e6f5';
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillRect(0, 488, 1024, 24);

  // City lights emissive map on landmasses
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = 1024;
  lightCanvas.height = 512;
  const lctx = lightCanvas.getContext('2d');
  lctx.fillStyle = '#000000';
  lctx.fillRect(0, 0, 1024, 512);

  const cityHubs = [
    [680, 240], [692, 260], [670, 222], [715, 238], [550, 165], [520, 150],
    [775, 195], [810, 185], [260, 165], [220, 175], [540, 260], [840, 365],
  ];
  cityHubs.forEach(([cx, cy]) => {
    for (let i = 0; i < 24; i++) {
      const x = cx + (Math.random() - 0.5) * 44;
      const y = cy + (Math.random() - 0.5) * 32;
      lctx.fillStyle = i % 3 === 0 ? 'rgba(255, 200, 110, 0.9)' : 'rgba(255, 170, 80, 0.55)';
      lctx.fillRect(x, y, 2.2, 2.2);
    }
  });

  // Cloud layer texture
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 512;
  cloudCanvas.height = 256;
  const cctx = cloudCanvas.getContext('2d');
  cctx.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512;
    const y = 25 + Math.random() * 206;
    const w = 18 + Math.random() * 54;
    const h = 6 + Math.random() * 14;
    cctx.fillStyle = `rgba(225, 238, 255, ${0.12 + Math.random() * 0.22})`;
    cctx.beginPath();
    cctx.ellipse(x, y, w, h, Math.random() * 0.4, 0, Math.PI * 2);
    cctx.fill();
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  const lightsTex = new THREE.CanvasTexture(lightCanvas);
  lightsTex.colorSpace = THREE.SRGBColorSpace;
  const cloudsTex = new THREE.CanvasTexture(cloudCanvas);
  cloudsTex.colorSpace = THREE.SRGBColorSpace;

  return { colorTex, lightsTex, cloudsTex };
}

function LeoSatelliteModel({ sat, isSelected, linkAvailable, onSelect, positionRef }) {
  const groupRef = useRef();
  const orbitClock = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    orbitClock.current += dt;
    const t = orbitClock.current * 0.22 + sat.phaseOffset;
    const r = 3.28 + (sat.altitudeKm - 528) * 0.005;
    const inc = THREE.MathUtils.degToRad(sat.inclination);
    const x = Math.cos(t) * r;
    const z = Math.sin(t) * r * Math.cos(inc);
    const y = Math.sin(t) * r * Math.sin(inc);

    if (groupRef.current) {
      groupRef.current.position.set(x, y, z);
      groupRef.current.lookAt(0, 0, 0);
      if (positionRef && sat.primary) {
        positionRef.current.set(x, y, z);
      }
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.playUiTap();
        onSelect(sat.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Spacecraft gold thermal foil bus */}
      <mesh castShadow>
        <boxGeometry args={[0.14, 0.14, 0.22]} />
        <meshStandardMaterial color="#d49b35" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Nadir communication dish facing Earth */}
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.025, 0.05, 14]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Twin Solar Panel Wings */}
      <mesh position={[0.32, 0, 0]}>
        <boxGeometry args={[0.42, 0.012, 0.16]} />
        <meshStandardMaterial color="#163e73" metalness={0.5} roughness={0.22} />
      </mesh>
      <mesh position={[-0.32, 0, 0]}>
        <boxGeometry args={[0.42, 0.012, 0.16]} />
        <meshStandardMaterial color="#163e73" metalness={0.5} roughness={0.22} />
      </mesh>
      {/* Solar boom truss */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.85, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} />
      </mesh>

      {/* Highlight ring for selected / primary satellite */}
      {(isSelected || sat.primary) && (
        <mesh>
          <ringGeometry args={[0.28, 0.32, 24]} />
          <meshBasicMaterial
            color={sat.primary && !linkAvailable ? '#ef4444' : isSelected ? '#ebb86c' : '#56ccf2'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.85}
            depthWrite={false}
          />
        </mesh>
      )}

      {sat.primary && (
        <Html position={[0, 0.26, 0]} center distanceFactor={6}>
          <button
            type="button"
            className="hw-hotspot"
            data-active={isSelected}
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playUiTap();
              onSelect(sat.id);
            }}
          >
            {sat.id}
          </button>
        </Html>
      )}
    </group>
  );
}

export function SatelliteScene() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const scene4Time = useSimulationStore((s) => s.scene4Time);
  const selectedSatelliteId = useSimulationStore((s) => s.selectedSatelliteId);
  const satelliteLinkAvailable = useSimulationStore((s) => s.satelliteLinkAvailable);
  const satPacketProgress = useSimulationStore((s) => s.satPacketProgress);
  const simState = useSimulationStore((s) => s.simState);
  const selectSatellite = useSimulationStore((s) => s.selectSatellite);

  const earthRef = useRef();
  const cloudsRef = useRef();
  const satPosRef = useRef(new THREE.Vector3(2.8, 1.6, 0.8));
  const packetRef = useRef();
  const uplinkLineRef = useRef();
  const downlinkLineRef = useRef();

  const { colorTex, lightsTex, cloudsTex } = useMemo(() => createEarthTextures(), []);

  // Earth surface coordinates for HUB_A and Ground Gateway (in Earth's local group)
  const hubSurface = useMemo(() => new THREE.Vector3(1.1, 0.82, 1.98), []);
  const gatewaySurface = useMemo(() => new THREE.Vector3(-0.95, 1.05, 1.92), []);
  const tempHubWorld = useMemo(() => new THREE.Vector3(), []);
  const tempGwWorld = useMemo(() => new THREE.Vector3(), []);
  const tempPacketPos = useMemo(() => new THREE.Vector3(), []);

  const uplinkPositions = useMemo(() => new Float32Array(6), []);
  const downlinkPositions = useMemo(() => new Float32Array(6), []);

  const visible = currentScene === 4;

  useFrame((state, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 0.05);

    if (earthRef.current) {
      earthRef.current.rotation.y += dt * 0.035;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.052;
    }

    if (earthRef.current && packetRef.current) {
      earthRef.current.updateMatrix();
      tempHubWorld.copy(hubSurface).applyMatrix4(earthRef.current.matrix);
      tempGwWorld.copy(gatewaySurface).applyMatrix4(earthRef.current.matrix);

      // Update dynamic uplink & downlink beams in place (zero per-frame geometry allocation)
      if (uplinkLineRef.current) {
        const attr = uplinkLineRef.current.geometry.attributes.position;
        if (attr) {
          attr.setXYZ(0, tempHubWorld.x, tempHubWorld.y, tempHubWorld.z);
          attr.setXYZ(1, satPosRef.current.x, satPosRef.current.y, satPosRef.current.z);
          attr.needsUpdate = true;
        }
      }
      if (downlinkLineRef.current) {
        const attr = downlinkLineRef.current.geometry.attributes.position;
        if (attr) {
          attr.setXYZ(0, satPosRef.current.x, satPosRef.current.y, satPosRef.current.z);
          attr.setXYZ(1, tempGwWorld.x, tempGwWorld.y, tempGwWorld.z);
          attr.needsUpdate = true;
        }
      }

      // Animate packet IT-10025 (Scene 4 forward, or Scene 7 reverse!)
      const p = currentScene === 4 ? satPacketProgress : 0.5;
      if (p < 0.5) {
        tempPacketPos.lerpVectors(tempHubWorld, satPosRef.current, p * 2);
      } else {
        tempPacketPos.lerpVectors(satPosRef.current, tempGwWorld, (p - 0.5) * 2);
      }
      packetRef.current.position.copy(tempPacketPos);
      packetRef.current.scale.setScalar(1 + 0.25 * Math.sin(state.clock.elapsedTime * 10));
    }
  });

  if (currentScene !== 4) return null;

  const isFailed = !satelliteLinkAvailable || simState === SIM_STATES.MESSAGE_PENDING;

  return (
    <group position={[0, 42, 0]}>
      <ambientLight intensity={0.45} color="#7aa2d4" />
      <directionalLight position={[12, 8, 10]} intensity={2.2} color="#fff6e8" />
      <Stars radius={55} depth={30} count={2400} factor={3.2} saturation={0.2} fade />

      {/* Ascending storm cloud deck passed during first 6 seconds */}
      {scene4Time < 7 && (
        <mesh position={[0, -5.8 - scene4Time * 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[48, 48]} />
          <meshBasicMaterial color="#18273b" transparent opacity={Math.max(0, 0.88 - scene4Time * 0.14)} />
        </mesh>
      )}

      {/* Detailed 3D Earth */}
      <group ref={earthRef} rotation={[0.18, -0.85, 0]}>
        <mesh>
          <sphereGeometry args={[2.38, 64, 48]} />
          <meshStandardMaterial
            map={colorTex}
            emissiveMap={lightsTex}
            emissive="#ffbe6b"
            emissiveIntensity={0.85}
            roughness={0.62}
            metalness={0.08}
          />
        </mesh>

        {/* Cloud layer */}
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[2.43, 48, 36]} />
          <meshStandardMaterial map={cloudsTex} transparent opacity={0.78} depthWrite={false} />
        </mesh>

        {/* HUB_A Surface Marker */}
        <mesh position={hubSurface}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color="#56ccf2" />
        </mesh>

        {/* Simulated Ground Gateway Surface Marker */}
        <mesh position={gatewaySurface}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
      </group>

      {/* Blue Atmospheric Layer Halo */}
      <mesh>
        <sphereGeometry args={[2.56, 48, 36]} />
        <shaderMaterial
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
          vertexShader={ATMOSPHERE_VERTEX}
          fragmentShader={ATMOSPHERE_FRAGMENT}
        />
      </mesh>

      {/* Orbital Path Rings */}
      {[51.6, 74, 45].map((incDeg, idx) => (
        <mesh key={idx} rotation={[Math.PI / 2 - THREE.MathUtils.degToRad(incDeg), 0.3 * idx, 0]}>
          <torusGeometry args={[3.32 + idx * 0.04, 0.008, 8, 96]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.22} />
        </mesh>
      ))}

      {/* 6 Orbiting LEO Satellites */}
      {SIMULATED_SATELLITES.map((sat) => (
        <LeoSatelliteModel
          key={sat.id}
          sat={sat}
          isSelected={selectedSatelliteId === sat.id}
          linkAvailable={satelliteLinkAvailable}
          onSelect={selectSatellite}
          positionRef={sat.primary ? satPosRef : null}
        />
      ))}

      {/* Dynamic Uplink & Downlink Beams */}
      <line ref={uplinkLineRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={uplinkPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={isFailed ? '#ef4444' : '#56ccf2'} transparent opacity={0.85} />
      </line>
      <line ref={downlinkLineRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={downlinkPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={isFailed ? '#ef4444' : '#34d399'} transparent opacity={0.85} />
      </line>

      {/* Traveling IT-10025 Orbital Packet */}
      <mesh ref={packetRef}>
        <octahedronGeometry args={[0.085, 0]} />
        <meshStandardMaterial
          color={isFailed ? '#ef4444' : '#ebb86c'}
          emissive={isFailed ? '#ef4444' : '#ebb86c'}
          emissiveIntensity={3.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

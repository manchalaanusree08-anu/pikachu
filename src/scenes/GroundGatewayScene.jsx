import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Scene 5: Simulated Satellite Ground Gateway compound at [60, 0, 0]
 * Large parabolic tracking dish, equipment shelter, backhaul link mast,
 * and incoming downlink beam from simulated LEO orbit.
 */
export function GroundGatewayScene() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const gatewayProgress = useSimulationStore((s) => s.gatewayProgress);
  const returnAckProgress = useSimulationStore((s) => s.returnAckProgress);

  const packetRef = useRef();

  // Parabolic dish profile via LatheGeometry
  const dishGeo = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const r = (i / 14) * 1.9;
      const y = (r * r) * 0.22;
      pts.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  // Downlink path: high sky -> dish feed horn -> equipment shelter -> backhaul mast -> rescue HQ
  const routeCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.5, 9.5, -5.5),
        new THREE.Vector3(-1.2, 3.05, -0.4), // Dish feed horn
        new THREE.Vector3(-1.2, 1.4, -0.4), // Pedestal waveguide
        new THREE.Vector3(2.0, 0.85, 0.2), // Equipment shelter
        new THREE.Vector3(4.5, 3.2, -1.5), // Microwave backhaul tower
        new THREE.Vector3(11.0, 3.6, -4.0), // Toward Rescue Centre
      ]),
    [],
  );

  const tempPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (currentScene !== 5 && currentScene !== 7) return;
    if (packetRef.current) {
      const p = currentScene === 5 ? gatewayProgress : 1 - returnAckProgress;
      routeCurve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), tempPos);
      packetRef.current.position.copy(tempPos);
      packetRef.current.scale.setScalar(1 + 0.25 * Math.sin(state.clock.elapsedTime * 11));
    }
  });

  if (currentScene !== 5) return null;

  return (
    <group position={[60, 0, 0]}>
      <ambientLight intensity={0.55} color="#7ea3d1" />
      <hemisphereLight args={['#6e97cc', '#182230', 0.7]} />
      <directionalLight position={[10, 14, 8]} intensity={1.45} color="#ffd8b0" castShadow />

      {/* Ground compound pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#18212b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[12, 0.1, 9]} />
        <meshStandardMaterial color="#2a3442" roughness={0.85} />
      </mesh>

      {/* Large Steerable Parabolic Satellite Dish */}
      <group position={[-1.2, 0.1, -0.4]}>
        {/* Pedestal */}
        <mesh position={[0, 0.75, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.52, 1.5, 16]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Gimbal yoke & tilted parabolic dish */}
        <group position={[0, 1.65, 0]} rotation={[0.62, -0.45, 0]}>
          <mesh geometry={dishGeo} castShadow>
            <meshStandardMaterial color="#e2e8f0" roughness={0.32} metalness={0.25} side={THREE.DoubleSide} />
          </mesh>
          {/* Feed horn + 3 tripod struts */}
          <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 0.24, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} />
          </mesh>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.72, 0.9, Math.sin(ang) * 0.72]}
              rotation={[Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5]}
            >
              <cylinderGeometry args={[0.025, 0.025, 1.45, 6]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Ground Station Control & RF Shelter */}
      <group position={[2.2, 0.1, 0.4]}>
        <RoundedBox args={[3.2, 1.9, 2.4]} radius={0.08} position={[0, 0.95, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </RoundedBox>
        {/* Exterior Status Light Strip */}
        <mesh position={[-1.61, 1.35, 0]}>
          <boxGeometry args={[0.04, 0.22, 1.4]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={2.0} />
        </mesh>
        {/* Cooling unit */}
        <mesh position={[1.7, 0.85, 0]}>
          <boxGeometry args={[0.35, 0.85, 0.95]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      </group>

      {/* Terrestrial Backhaul Relay Mast */}
      <group position={[4.5, 0.1, -1.5]}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.16, 3.6, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        <mesh position={[0.15, 3.1, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.26, 0.08, 0.25, 14]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
      </group>

      {/* Glowing Downlink Beam */}
      <mesh position={[-2.85, 6.25, -2.95]} rotation={[0.55, 0, -0.42]}>
        <cylinderGeometry args={[0.025, 0.025, 8.8, 8]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.45} />
      </mesh>

      {/* Traveling Packet IT-10025 */}
      <mesh ref={packetRef}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={3.8} toneMapped={false} />
      </mesh>

      <Html position={[-1.2, 3.6, -0.4]} center distanceFactor={8}>
        <div className="hw-hotspot" data-active="true">
          SIMULATED GROUND GATEWAY · RX LOCKED
        </div>
      </Html>
    </group>
  );
}

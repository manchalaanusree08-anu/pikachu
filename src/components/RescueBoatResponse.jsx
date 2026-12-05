import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Scene 9 Simulated Rescue Boat & Personnel approaching the flooded causeway island.
 */
export function RescueBoatResponse() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const scene9Time = useSimulationStore((s) => s.scene9Time);

  const boatRef = useRef();
  const beaconRef = useRef();

  useFrame((state) => {
    if (currentScene !== 9) return;
    const t = state.clock.elapsedTime;
    const approach = Math.min(scene9Time / 11.0, 1);
    const eased = THREE.MathUtils.smoothstep(approach, 0, 1);

    if (boatRef.current) {
      const z = THREE.MathUtils.lerp(-14.5, -2.35, eased);
      const x = THREE.MathUtils.lerp(-1.4, -1.25, eased);
      const bob = Math.sin(t * 2.8) * 0.03;
      const pitch = Math.cos(t * 2.2) * 0.035;
      boatRef.current.position.set(x, 0.19 + bob, z);
      boatRef.current.rotation.set(pitch, 0.14, Math.sin(t * 1.9) * 0.025);
    }

    if (beaconRef.current) {
      beaconRef.current.intensity = Math.sin(t * 14) > 0 ? 6.5 : 0.6;
    }
  });

  if (currentScene !== 9) return null;

  return (
    <group ref={boatRef} position={[-1.4, 0.19, -14.5]}>
      {/* Inflatable orange rescue pontoons */}
      <mesh position={[-0.58, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.18, 2.2, 8, 14]} />
        <meshStandardMaterial color="#ea580c" roughness={0.38} />
      </mesh>
      <mesh position={[0.58, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.18, 2.2, 8, 14]} />
        <meshStandardMaterial color="#ea580c" roughness={0.38} />
      </mesh>
      {/* Bow curve */}
      <mesh position={[0, 0.16, 1.25]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.18, 1.0, 8, 12]} />
        <meshStandardMaterial color="#ea580c" roughness={0.38} />
      </mesh>
      {/* Boat deck */}
      <RoundedBox args={[1.05, 0.12, 2.2]} radius={0.03} position={[0, 0.08, -0.05]}>
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </RoundedBox>

      {/* Rescue Personnel (2 responders in life vests) */}
      {[
        { x: -0.22, z: 0.35 },
        { x: 0.22, z: -0.35 },
      ].map((p, idx) => (
        <group key={idx} position={[p.x, 0.15, p.z]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.13, 0.44, 10]} />
            <meshStandardMaterial color="#162d47" />
          </mesh>
          {/* High-vis rescue life vest */}
          <mesh position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.135, 0.14, 0.28, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.35} />
          </mesh>
          {/* Head & Rescue Helmet */}
          <mesh position={[0, 0.82, 0]}>
            <sphereGeometry args={[0.095, 14, 12]} />
            <meshStandardMaterial color="#f0c0a3" />
          </mesh>
          <mesh position={[0, 0.87, 0]}>
            <sphereGeometry args={[0.104, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#facc15" roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Bow Searchlight + Flashing Emergency Beacon */}
      <mesh position={[0, 0.38, 1.25]}>
        <boxGeometry args={[0.2, 0.14, 0.16]} />
        <meshStandardMaterial color="#e2e8f0" emissive="#fef08a" emissiveIntensity={3.5} />
      </mesh>
      <spotLight
        position={[0, 0.45, 1.32]}
        angle={0.45}
        penumbra={0.5}
        intensity={18}
        distance={14}
        color="#fef9c3"
      />
      <mesh position={[0, 0.95, -0.95]}>
        <cylinderGeometry args={[0.04, 0.04, 0.7, 8]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 1.32, -0.95]}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={3.0} />
      </mesh>
      <pointLight ref={beaconRef} position={[0, 1.4, -0.95]} color="#38bdf8" intensity={4} distance={10} />
    </group>
  );
}

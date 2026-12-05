import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function SatelliteAntennaModel({ position = [0.16, 0.62, 0.0], onSelect, selected, uplinking }) {
  const pulse1Ref = useRef();
  const pulse2Ref = useRef();

  // Coaxial RF feed cable running from Satellite Modem top SMA through roof gland to Antenna
  const feedCoaxGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.084, -0.47, 0.025),
      new THREE.Vector3(0.07, -0.32, 0.02),
      new THREE.Vector3(0.03, -0.18, 0.0),
      new THREE.Vector3(0.0, -0.04, 0.0),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.006, 8, false);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pulse1Ref.current && pulse2Ref.current) {
      if (uplinking) {
        const p1 = (t * 1.4) % 1;
        const p2 = (t * 1.4 + 0.5) % 1;
        pulse1Ref.current.visible = true;
        pulse2Ref.current.visible = true;
        pulse1Ref.current.position.set(0, 0.14 + p1 * 0.75, 0);
        pulse1Ref.current.scale.setScalar(0.5 + p1 * 1.8);
        pulse2Ref.current.position.set(0, 0.14 + p2 * 0.75, 0);
        pulse2Ref.current.scale.setScalar(0.5 + p2 * 1.8);
      } else {
        pulse1Ref.current.visible = false;
        pulse2Ref.current.visible = false;
      }
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.('antenna');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Continuous RF Coaxial Cable from Satellite Modem */}
      <mesh geometry={feedCoaxGeo}>
        <meshStandardMaterial color="#101319" roughness={0.5} />
      </mesh>

      {/* Mast Gimbal Bracket */}
      <mesh position={[0, -0.03, 0]}>
        <cylinderGeometry args={[0.022, 0.026, 0.12, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Skyward-Angled Active Satellite Patch + Helical Feed Antenna */}
      <group rotation={[-0.36, 0, -0.14]}>
        {selected && (
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.02, 20]} />
            <meshBasicMaterial color="#ebb86c" transparent opacity={0.4} />
          </mesh>
        )}

        {/* Ground plane aluminum base */}
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.11, 0.018, 20]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Ceramic active L-band radome dome */}
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.088, 0.055, 20]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.25} />
        </mesh>
        {/* Central helical stub */}
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.016, 0.02, 0.06, 12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
        </mesh>

        {/* Animated Simulated Satellite Uplink Signal Rings */}
        <mesh ref={pulse1Ref} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[0.12, 0.008, 8, 24]} />
          <meshBasicMaterial color="#ebb86c" transparent opacity={0.85} />
        </mesh>
        <mesh ref={pulse2Ref} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[0.12, 0.008, 8, 24]} />
          <meshBasicMaterial color="#56ccf2" transparent opacity={0.85} />
        </mesh>
      </group>
    </group>
  );
}

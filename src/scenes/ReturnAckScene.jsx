import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Scene 7 3D visual return trajectory:
 * Emerald-cyan ACK packet for IT-10025 descends from simulated LEO orbit -> HUB_A antenna ->
 * HUB_A LoRa whip -> survivor's smartphone in the flooded town.
 */
export function ReturnAckScene({ phoneRef }) {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const returnAckProgress = useSimulationStore((s) => s.returnAckProgress);

  const packetRef = useRef();
  const ringRef = useRef();
  const phonePos = useMemo(() => new THREE.Vector3(0.18, 1.55, 0.25), []);
  const tempPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (currentScene !== 7) return;
    if (phoneRef?.current) {
      phoneRef.current.getWorldPosition(phonePos);
    }

    // Multi-segment return curve: Sky Orbit -> HUB_A Sat Antenna -> HUB_A Enclosure -> LoRa Arc -> Smartphone
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(14.0, 14.5, -24.0),
      new THREE.Vector3(7.35, 3.35, -9.75), // HUB_A Sat Antenna
      new THREE.Vector3(7.15, 2.4, -9.65), // HUB_A UNO Q / LoRa
      new THREE.Vector3(3.6, 3.6, -4.8), // LoRa mid-arc
      phonePos.clone(), // Survivor Smartphone
    ]);

    curve.getPointAt(THREE.MathUtils.clamp(returnAckProgress, 0, 1), tempPos);
    if (packetRef.current) {
      packetRef.current.position.copy(tempPos);
      packetRef.current.rotation.y = state.clock.elapsedTime * 5.2;
    }
    if (ringRef.current) {
      ringRef.current.position.copy(tempPos);
      ringRef.current.scale.setScalar(1 + 0.35 * Math.sin(state.clock.elapsedTime * 10));
    }
  });

  if (currentScene !== 7) return null;

  return (
    <group>
      <mesh ref={packetRef}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#34d399" emissive="#34d399" emissiveIntensity={4.2} toneMapped={false} />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[0.28, 0.02, 8, 24]} />
        <meshBasicMaterial color="#56ccf2" transparent opacity={0.85} />
      </mesh>
      <pointLight position={tempPos} color="#34d399" intensity={5.2} distance={8} />
    </group>
  );
}

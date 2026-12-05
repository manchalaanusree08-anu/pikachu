import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { SIM_STATES } from '../simulation/stateMachine';

/**
 * Animated glowing S-NeTRA data packet (IT-10025) traveling from the smartphone
 * across the flooded town street to the HUB_A external LoRa whip antenna.
 */
export function LoraPacketPulse({ phoneRef }) {
  const simState = useSimulationStore((s) => s.simState);
  const packetProgress = useSimulationStore((s) => s.packetProgress);
  const advancePacketProgress = useSimulationStore((s) => s.advancePacketProgress);

  const packetRef = useRef();
  const ringRef = useRef();

  // World position of HUB_A's external LoRa whip antenna tip
  const hubPos = useMemo(() => new THREE.Vector3(7.05, 2.86, -9.55), []);
  const startPos = useMemo(() => new THREE.Vector3(0.18, 1.55, 0.25), []);
  const midPos = useMemo(() => new THREE.Vector3(3.6, 3.85, -4.8), []);
  const tempPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    if (simState !== SIM_STATES.LORA_TRANSMITTING) return;
    advancePacketProgress(delta);

    if (phoneRef?.current) {
      phoneRef.current.getWorldPosition(startPos);
    }

    const t = packetProgress;
    const oneMinusT = 1 - t;
    tempPos
      .set(0, 0, 0)
      .addScaledVector(startPos, oneMinusT * oneMinusT)
      .addScaledVector(midPos, 2 * oneMinusT * t)
      .addScaledVector(hubPos, t * t);

    if (packetRef.current) {
      packetRef.current.position.copy(tempPos);
      packetRef.current.rotation.y = state.clock.elapsedTime * 5.0;
      packetRef.current.rotation.x = state.clock.elapsedTime * 3.2;
    }
    if (ringRef.current) {
      ringRef.current.position.copy(tempPos);
      const pulse = 1 + 0.45 * Math.sin(state.clock.elapsedTime * 12);
      ringRef.current.scale.setScalar(pulse);
    }
  });

  if (simState !== SIM_STATES.LORA_TRANSMITTING) return null;

  return (
    <group>
      <mesh ref={packetRef}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial
          color="#56ccf2"
          emissive="#56ccf2"
          emissiveIntensity={4.0}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[0.24, 0.018, 8, 24]} />
        <meshBasicMaterial color="#ebb86c" transparent opacity={0.85} />
      </mesh>
      <pointLight position={tempPos} color="#56ccf2" intensity={4.8} distance={7} />
    </group>
  );
}

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export function EnvironmentalSensorsModel({ position = [-0.13, -0.17, 0.02], onSelect, selected }) {
  const waterLedRef = useRef();

  useFrame((state) => {
    if (waterLedRef.current) {
      waterLedRef.current.emissiveIntensity = 1.2 + Math.sin(state.clock.elapsedTime * 5) * 0.8;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.('sensors');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {selected && (
        <mesh position={[0.06, 0, -0.009]}>
          <boxGeometry args={[0.32, 0.11, 0.003]} />
          <meshBasicMaterial color="#56ccf2" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      )}

      {/* Mounting DIN Sensor Rail */}
      <mesh position={[0.06, 0.01, -0.003]}>
        <boxGeometry args={[0.3, 0.078, 0.006]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* 1. Water-Level Sensor + Vertical Probe Tube */}
      <group position={[-0.06, 0.01, 0.008]}>
        <mesh castShadow>
          <boxGeometry args={[0.044, 0.056, 0.014]} />
          <meshStandardMaterial color="#0f4c81" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.085, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.14, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0.012, 0.018, 0.008]}>
          <sphereGeometry args={[0.0035, 8, 8]} />
          <meshStandardMaterial ref={waterLedRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* 2. Soil-Moisture Capacitive Probe */}
      <group position={[0.0, 0.01, 0.008]}>
        <mesh castShadow>
          <boxGeometry args={[0.036, 0.052, 0.008]} />
          <meshStandardMaterial color="#181f2a" roughness={0.5} />
        </mesh>
        <mesh position={[-0.008, -0.045, 0]}>
          <boxGeometry args={[0.01, 0.046, 0.004]} />
          <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0.008, -0.045, 0]}>
          <boxGeometry args={[0.01, 0.046, 0.004]} />
          <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* 3. Temperature / Humidity Sensor (Louver Housing) */}
      <group position={[0.06, 0.01, 0.01]}>
        <mesh castShadow>
          <boxGeometry args={[0.04, 0.052, 0.018]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <boxGeometry args={[0.028, 0.034, 0.003]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} />
        </mesh>
      </group>

      {/* 4. Gas Sensor (Stainless Mesh Cylinder) */}
      <group position={[0.12, 0.01, 0.01]}>
        <mesh>
          <boxGeometry args={[0.04, 0.044, 0.006]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.022, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
        </mesh>
      </group>

      {/* 5. Vibration / Tilt Sensor */}
      <group position={[0.175, 0.01, 0.008]}>
        <mesh>
          <boxGeometry args={[0.034, 0.048, 0.008]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.005, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.016, 10]} />
          <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

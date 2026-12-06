import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createModemFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1e2430';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(235, 184, 108, 0.7)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = '#ebb86c';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('SAT MODEM', 26, 56);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('S-NeTRA UPLINK', 26, 84);
  ctx.fillStyle = '#56ccf2';
  ctx.font = '15px monospace';
  ctx.fillText('SIMULATED LINK', 26, 114);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px monospace';
  ctx.fillText('UART <- UNO Q', 26, 214);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function SatelliteModemModel({ position = [0.22, 0.05, 0.025], onSelect, selected, active }) {
  const txLedRef = useRef();
  const faceTex = useMemo(() => createModemFaceTexture(), []);

  useFrame((state) => {
    if (txLedRef.current) {
      txLedRef.current.emissiveIntensity = active
        ? 1.7 + Math.sin(state.clock.elapsedTime * 6.5) * 0.9
        : 0.25;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.('modem');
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
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.148, 0.168, 0.003]} />
          <meshBasicMaterial color="#ebb86c" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      )}

      {/* Anodized Satellite Modem Transceiver Housing */}
      <mesh castShadow>
        <boxGeometry args={[0.132, 0.152, 0.032]} />
        <meshStandardMaterial color="#1c222d" metalness={0.62} roughness={0.35} />
      </mesh>
      {/* Front etched label face */}
      <mesh position={[0, 0, 0.0165]}>
        <planeGeometry args={[0.124, 0.144]} />
        <meshStandardMaterial map={faceTex} roughness={0.35} metalness={0.2} />
      </mesh>

      {/* Gold SMA RF Output Bulkhead on top */}
      <mesh position={[0.024, 0.086, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.022, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* UART Connector Block (left edge facing UNO Q) */}
      <mesh position={[-0.072, -0.02, 0]}>
        <boxGeometry args={[0.014, 0.042, 0.018]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>

      {/* Status LEDs */}
      <mesh position={[0.038, -0.045, 0.017]}>
        <sphereGeometry args={[0.004, 8, 8]} />
        <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.022, -0.045, 0.017]}>
        <sphereGeometry args={[0.004, 8, 8]} />
        <meshStandardMaterial ref={txLedRef} color="#ebb86c" emissive="#f59e0b" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

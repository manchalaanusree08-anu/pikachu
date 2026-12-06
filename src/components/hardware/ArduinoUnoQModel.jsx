import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { SIM_STATES } from '../../simulation/stateMachine';

function createUnoQSilkscreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Authentic Arduino teal-blue solder mask
  ctx.fillStyle = '#006b76';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle copper PCB traces under solder mask
  ctx.strokeStyle = '#07828f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(90 + i * 24, 38);
    ctx.lineTo(130 + i * 18, 130);
    ctx.lineTo(220 + i * 10, 175);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(140 + i * 20, 346);
    ctx.lineTo(175 + i * 14, 245);
    ctx.stroke();
  }

  // White silkscreen border & branding
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 484, 356);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('ARDUINO', 280, 108);
  ctx.fillStyle = '#7de2f0';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('UNO Q', 280, 150);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('DIGITAL 0..13 / SPI / I2C', 130, 56);
  ctx.fillText('POWER   ANALOG IN A0..A5', 130, 338);
  ctx.fillText('HUB_A EDGE CORE', 280, 176);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function ArduinoUnoQModel({ position = [0, 0.06, 0.02], onSelect, selected, processing }) {
  const procLedRef = useRef();
  const txLedRef = useRef();
  const silkTex = useMemo(() => createUnoQSilkscreenTexture(), []);
  const simState = useSimulationStore((s) => s.simState);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const isProcessing = processing || simState === SIM_STATES.UNOQ_PROCESSING;
    if (procLedRef.current) {
      procLedRef.current.emissiveIntensity = isProcessing ? 1.6 + Math.sin(t * 6.5) * 0.9 : 0.4;
    }
    if (txLedRef.current) {
      txLedRef.current.emissiveIntensity = isProcessing ? 1.5 + Math.cos(t * 7.5) * 0.8 : 0.15;
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    onSelect?.('unoq');
  };

  return (
    <group
      position={position}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
    >
      {/* Selection highlight halo (behind PCB to prevent Z-fighting) */}
      {selected && (
        <mesh position={[0, 0, -0.008]}>
          <boxGeometry args={[0.236, 0.182, 0.003]} />
          <meshBasicMaterial color="#56ccf2" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      )}

      {/* Main UNO Q PCB */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.166, 0.008]} />
        <meshStandardMaterial map={silkTex} roughness={0.35} metalness={0.18} />
      </mesh>

      {/* Corner gold mounting pads */}
      {[
        [-0.098, 0.072],
        [0.098, 0.072],
        [-0.098, -0.072],
        [0.098, -0.072],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.0045]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.003, 12]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Dual-chip UNO Q Architecture: Main SoC + Real-time MCU */}
      <mesh position={[0.015, -0.008, 0.009]} castShadow>
        <boxGeometry args={[0.048, 0.048, 0.008]} />
        <meshStandardMaterial color="#181c24" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Subtle metallic processor cap */}
      <mesh position={[0.015, -0.008, 0.0135]}>
        <boxGeometry args={[0.032, 0.032, 0.0015]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Secondary Microcontroller IC */}
      <mesh position={[-0.042, 0.015, 0.0075]}>
        <boxGeometry args={[0.026, 0.026, 0.006]} />
        <meshStandardMaterial color="#1b2029" roughness={0.4} />
      </mesh>

      {/* USB-C Connector (left edge top) */}
      <mesh position={[-0.105, 0.036, 0.01]} castShadow>
        <boxGeometry args={[0.028, 0.034, 0.014]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Power Barrel / Terminal Jack (left edge bottom) */}
      <mesh position={[-0.102, -0.042, 0.012]} castShadow>
        <boxGeometry args={[0.032, 0.028, 0.018]} />
        <meshStandardMaterial color="#141820" roughness={0.5} />
      </mesh>

      {/* Top & Bottom Black Female Pin Header Strips */}
      <mesh position={[0.018, 0.072, 0.011]}>
        <boxGeometry args={[0.145, 0.013, 0.016]} />
        <meshStandardMaterial color="#11141a" roughness={0.55} />
      </mesh>
      <mesh position={[0.022, -0.072, 0.011]}>
        <boxGeometry args={[0.132, 0.013, 0.016]} />
        <meshStandardMaterial color="#11141a" roughness={0.55} />
      </mesh>

      {/* Qwiic / I2C White JST Connector */}
      <mesh position={[0.088, -0.026, 0.009]}>
        <boxGeometry args={[0.018, 0.024, 0.01]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>

      {/* Reset Tactile Button */}
      <mesh position={[-0.085, 0.002, 0.009]}>
        <boxGeometry args={[0.015, 0.015, 0.008]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} />
      </mesh>
      <mesh position={[-0.085, 0.002, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.004, 10]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>

      {/* Status LEDs: PWR (green), PROC (cyan), TX (amber) */}
      <mesh position={[0.078, 0.042, 0.007]}>
        <boxGeometry args={[0.008, 0.005, 0.004]} />
        <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={2.0} />
      </mesh>
      <mesh position={[0.078, 0.03, 0.007]}>
        <boxGeometry args={[0.008, 0.005, 0.004]} />
        <meshStandardMaterial ref={procLedRef} color="#56ccf2" emissive="#56ccf2" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0.078, 0.018, 0.007]}>
        <boxGeometry args={[0.008, 0.005, 0.004]} />
        <meshStandardMaterial ref={txLedRef} color="#ebb86c" emissive="#f59e0b" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

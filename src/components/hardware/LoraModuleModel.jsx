import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createLoraSilkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b1d42';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('SX1262', 24, 52);
  ctx.fillStyle = '#ebb86c';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('IN865 LoRa', 24, 82);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('SPI -> UNO Q', 24, 224);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function LoraModuleModel({ position = [-0.21, 0.07, 0.02], onSelect, selected, active }) {
  const rxLedRef = useRef();
  const silkTex = useMemo(() => createLoraSilkTexture(), []);

  // Curved coaxial pigtail from SX1262 SMA port up to the external LoRa whip antenna
  const coaxGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.056, 0.012),
      new THREE.Vector3(-0.02, 0.14, 0.02),
      new THREE.Vector3(-0.04, 0.25, 0.01),
      new THREE.Vector3(-0.04, 0.29, -0.02),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.0045, 8, false);
  }, []);

  useFrame((state) => {
    if (rxLedRef.current) {
      rxLedRef.current.emissiveIntensity = active
        ? 1.6 + Math.sin(state.clock.elapsedTime * 6.5) * 0.9
        : 0.35;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.('lora');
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
        <mesh position={[0, 0, -0.008]}>
          <boxGeometry args={[0.126, 0.114, 0.003]} />
          <meshBasicMaterial color="#56ccf2" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      )}

      {/* SX1262 Module PCB */}
      <mesh castShadow>
        <boxGeometry args={[0.11, 0.098, 0.007]} />
        <meshStandardMaterial map={silkTex} roughness={0.38} metalness={0.2} />
      </mesh>

      {/* Silver RF Shield Can */}
      <mesh position={[0, 0.005, 0.01]} castShadow>
        <boxGeometry args={[0.062, 0.05, 0.012]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* Gold SMA Edge Antenna Connector */}
      <mesh position={[0, 0.055, 0.006]}>
        <cylinderGeometry args={[0.008, 0.008, 0.018, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Coaxial RF pigtail + External 865 MHz LoRa Whip Antenna on top of enclosure */}
      <mesh geometry={coaxGeo}>
        <meshStandardMaterial color="#181c24" roughness={0.6} />
      </mesh>
      <group position={[-0.04, 0.29, -0.02]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.012, 0.014, 0.05, 10]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.007, 0.011, 0.25, 10]} />
          <meshStandardMaterial color="#11151d" roughness={0.4} />
        </mesh>
      </group>

      {/* SPI pin header block (right side toward UNO Q) */}
      <mesh position={[0.045, -0.01, 0.008]}>
        <boxGeometry args={[0.012, 0.055, 0.012]} />
        <meshStandardMaterial color="#11141a" roughness={0.5} />
      </mesh>

      {/* RX Activity LED */}
      <mesh position={[-0.036, -0.032, 0.006]}>
        <boxGeometry args={[0.008, 0.005, 0.004]} />
        <meshStandardMaterial ref={rxLedRef} color="#56ccf2" emissive="#56ccf2" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

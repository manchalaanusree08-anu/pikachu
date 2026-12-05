import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { soundEngine } from '../audio/soundEngine';

function createPhoneCanvasTexture(mode = 'alert') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#131924');
  grad.addColorStop(1, '#090d14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Status bar
  ctx.fillStyle = mode === 'ack' ? '#34d399' : '#f87171';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(mode === 'ack' ? 'ACK RECEIVED · HUB_A' : 'NO CELLULAR SERVICE', 34, 60);

  // Official circular dark-green itantra logo mark
  ctx.fillStyle = '#0e4a33';
  ctx.beginPath();
  ctx.arc(106, 155, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  const bars = [
    [82, 148, 5, 14],
    [91, 140, 5, 30],
    [100, 128, 6, 54],
    [110, 134, 6, 42],
    [120, 142, 5, 26],
    [129, 149, 5, 12],
  ];
  bars.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('itantra', 166, 162);
  ctx.fillStyle = '#ebb86c';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('EDGE EMERGENCY', 166, 192);

  if (mode === 'ack') {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(36, 280, 440, 400, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('RESCUE ACKNOWLEDGED', 64, 345);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Your emergency alert has', 64, 420);
    ctx.fillText('reached the rescue', 64, 462);
    ctx.fillText('coordination centre.', 64, 504);

    ctx.fillStyle = '#ebb86c';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Help is being coordinated.', 64, 575);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px monospace';
    ctx.fillText('MSG: IT-10025 · VERIFIED', 64, 642);
  } else {
    ctx.fillStyle = '#f1f5fb';
    ctx.font = 'bold 108px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('19:07', 256, 330);

    ctx.fillStyle = 'rgba(225, 73, 91, 0.18)';
    ctx.strokeStyle = 'rgba(225, 73, 91, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(36, 420, 440, 260, 26);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ebb86c';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('LOCAL iTANTRA LINK: READY', 62, 474);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('HUB_A Detected via LoRa', 62, 526);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '23px sans-serif';
    ctx.fillText('Cellular offline. Tap to open', 62, 574);
    ctx.fillText('SOS & Satellite Relay.', 62, 608);

    ctx.fillStyle = '#e1495b';
    ctx.beginPath();
    ctx.roundRect(72, 810, 368, 90, 45);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('OPEN iTANTRA SOS', 256, 865);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Smartphone3D = React.forwardRef(function Smartphone3D(props, ref) {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const scene1Phase = useSimulationStore((s) => s.scene1Phase);
  const phoneTakenOut = useSimulationStore((s) => s.phoneTakenOut);
  const inspectSmartphone = useSimulationStore((s) => s.inspectSmartphone);

  const [hovered, setHovered] = React.useState(false);
  const screenGlowRef = useRef();

  const alertTexture = useMemo(() => createPhoneCanvasTexture('alert'), []);
  const ackTexture = useMemo(() => createPhoneCanvasTexture('ack'), []);
  const activeTex = currentScene >= 8 ? ackTexture : alertTexture;

  useFrame((state) => {
    if (screenGlowRef.current) {
      const pulse = 0.85 + 0.25 * Math.sin(state.clock.elapsedTime * 3.5);
      screenGlowRef.current.intensity = phoneTakenOut || currentScene >= 8 ? 1.5 * pulse : 0;
    }
  });

  const handlePhoneClick = (e) => {
    e.stopPropagation();
    if (currentScene === 1 && phoneTakenOut) {
      soundEngine.startRainAmbience();
      soundEngine.playUiTap();
      inspectSmartphone();
    }
  };

  return (
    <group
      ref={ref}
      {...props}
      onClick={handlePhoneClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (currentScene === 1 && phoneTakenOut) {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <RoundedBox args={[0.078, 0.162, 0.01]} radius={0.011} smoothness={4} castShadow>
        <meshStandardMaterial
          color={hovered ? '#3b485c' : '#1f2530'}
          metalness={0.75}
          roughness={0.28}
        />
      </RoundedBox>

      <RoundedBox args={[0.028, 0.034, 0.004]} radius={0.005} position={[-0.018, 0.054, -0.006]}>
        <meshStandardMaterial color="#11151d" metalness={0.6} roughness={0.2} />
      </RoundedBox>

      <mesh position={[0, 0, 0.0058]}>
        <planeGeometry args={[0.07, 0.148]} />
        <meshStandardMaterial
          map={activeTex}
          emissiveMap={activeTex}
          emissive="#ffffff"
          emissiveIntensity={currentScene === 2 ? 0.45 : 1.05}
          roughness={0.14}
          metalness={0.05}
        />
      </mesh>

      <pointLight
        ref={screenGlowRef}
        position={[0, 0, 0.09]}
        color={currentScene >= 8 ? '#6ee7b7' : '#90c2ff'}
        intensity={0}
        distance={1.4}
      />

      {currentScene === 1 && (scene1Phase === 'phone_reveal' || scene1Phase === 'phone_ready') && (
        <Html position={[0, 0.135, 0.02]} center distanceFactor={1.25}>
          <button
            type="button"
            className="hotspot-badge"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.startRainAmbience();
              soundEngine.playUiTap();
              inspectSmartphone();
            }}
          >
            <span className="hotspot-ring" aria-hidden="true" />
            Click Phone to Open itantra
          </button>
        </Html>
      )}
    </group>
  );
});

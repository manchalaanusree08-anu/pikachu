import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';

function createCommandWallTexture(emergencyType = 'FLOOD', acknowledged = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070f1b';
  ctx.fillRect(0, 0, 1024, 512);

  // Tactical map grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Simulated river/flood contour lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(80, 390);
  ctx.bezierCurveTo(260, 290, 420, 360, 620, 210);
  ctx.stroke();

  // Flood alert zone circle
  ctx.fillStyle = acknowledged ? 'rgba(52, 211, 153, 0.22)' : 'rgba(225, 73, 91, 0.26)';
  ctx.strokeStyle = acknowledged ? '#34d399' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(380, 275, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('HUB_A · SECTOR 4', 285, 188);

  // Right-side Incident Summary Panel
  ctx.fillStyle = 'rgba(14, 24, 40, 0.9)';
  ctx.strokeStyle = acknowledged ? '#34d399' : '#e1495b';
  ctx.lineWidth = 3;
  ctx.fillRect(630, 54, 348, 404);
  ctx.strokeRect(630, 54, 348, 404);

  ctx.fillStyle = acknowledged ? '#34d399' : '#f87171';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(acknowledged ? 'RESCUE DISPATCHED' : 'iTANTRA EMERGENCY ALERT', 652, 102);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('MSG ID  : IT-10025', 654, 158);
  ctx.fillText('SOURCE  : HUB_A', 654, 196);
  ctx.fillText(`TYPE    : ${emergencyType}`, 654, 234);
  ctx.fillText('PRIORITY: CRITICAL', 654, 272);
  ctx.fillText('ROUTE   : SAT RELAY (SIM)', 654, 310);
  ctx.fillStyle = acknowledged ? '#6ee7b7' : '#fbbf24';
  ctx.fillText(acknowledged ? 'STATUS  : ACKNOWLEDGED' : 'STATUS  : RECEIVED', 654, 356);

  // Official itantra circular emblem top-left
  ctx.fillStyle = '#0e4a33';
  ctx.beginPath();
  ctx.arc(72, 68, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(58, 60, 4, 16);
  ctx.fillRect(65, 52, 5, 32);
  ctx.fillRect(73, 46, 5, 44);
  ctx.fillRect(81, 55, 4, 26);

  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('itantra RESCUE OPS HQ (SIM)', 114, 77);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function RescueOperator({ position, rotationY = 0, hairColor = '#1e2433', offset = 0 }) {
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime + offset;
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.7) * 0.14;
      headRef.current.rotation.x = Math.sin(t * 0.5) * 0.05;
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -0.75 + Math.sin(t * 6.5) * 0.05;
      rightArmRef.current.rotation.x = -0.75 + Math.cos(t * 6.2) * 0.05;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Chair */}
      <mesh position={[0, 0.44, -0.05]}>
        <boxGeometry args={[0.42, 0.07, 0.42]} />
        <meshStandardMaterial color="#181e28" />
      </mesh>
      <mesh position={[0, 0.78, -0.22]}>
        <boxGeometry args={[0.38, 0.62, 0.06]} />
        <meshStandardMaterial color="#181e28" />
      </mesh>

      {/* Seated Legs */}
      <mesh position={[0.1, 0.5, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.058, 0.36, 10]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.1, 0.5, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.065, 0.058, 0.36, 10]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      {/* Torso (Rescue Operations Uniform Jacket) */}
      <RoundedBox args={[0.36, 0.46, 0.2]} radius={0.06} position={[0, 0.74, -0.02]}>
        <meshStandardMaterial color="#162d47" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.85, -0.02]}>
        <boxGeometry args={[0.37, 0.04, 0.21]} />
        <meshStandardMaterial color="#ebb86c" />
      </mesh>

      {/* Arms reaching desk keyboard */}
      <mesh ref={leftArmRef} position={[0.2, 0.84, 0.08]} rotation={[-0.75, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.035, 0.36, 10]} />
        <meshStandardMaterial color="#162d47" />
      </mesh>
      <mesh ref={rightArmRef} position={[-0.2, 0.84, 0.08]} rotation={[-0.75, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.035, 0.36, 10]} />
        <meshStandardMaterial color="#162d47" />
      </mesh>

      {/* Head & Hair */}
      <group ref={headRef} position={[0, 1.08, 0]}>
        <mesh>
          <sphereGeometry args={[0.105, 18, 16]} />
          <meshStandardMaterial color="#f2c4aa" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.03, -0.015]}>
          <sphereGeometry args={[0.112, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={hairColor} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Scene 6: Detailed 3D Rescue Coordination Centre at [-60, 0, 0]
 */
export function RescueStationScene() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const emergencyType = useSimulationStore((s) => s.emergencyType);
  const rescueAcknowledged = useSimulationStore((s) => s.rescueAcknowledged);
  const simState = useSimulationStore((s) => s.simState);

  const alertBeaconRef = useRef();
  const alertPlayedRef = useRef(false);

  useEffect(() => {
    if (currentScene === 6 && simState === SIM_STATES.RESCUE_RECEIVED && !alertPlayedRef.current) {
      alertPlayedRef.current = true;
      soundEngine.playRescueAlert();
    }
    if (currentScene !== 6) {
      alertPlayedRef.current = false;
    }
  }, [currentScene, simState]);

  const wallTex = useMemo(
    () => createCommandWallTexture(emergencyType, rescueAcknowledged),
    [emergencyType, rescueAcknowledged],
  );

  useFrame((state) => {
    if (currentScene !== 6) return;
    if (alertBeaconRef.current) {
      const pulse = rescueAcknowledged ? 1.0 : 1.5 + Math.sin(state.clock.elapsedTime * 8) * 1.4;
      alertBeaconRef.current.intensity = pulse;
    }
  });

  if (currentScene !== 6) return null;

  return (
    <group position={[-60, 0, 0]}>
      <ambientLight intensity={0.45} color="#7ca4d4" />
      <pointLight position={[0, 3.8, 1.5]} color="#dbeafe" intensity={8} distance={16} />
      <pointLight
        ref={alertBeaconRef}
        position={[0, 3.2, -3.2]}
        color={rescueAcknowledged ? '#34d399' : '#f43f5e'}
        intensity={2.2}
        distance={10}
      />

      {/* Operations Room Floor & Walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 14]} />
        <meshStandardMaterial color="#101724" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.6, -4.4]}>
        <boxGeometry args={[14, 5.2, 0.25]} />
        <meshStandardMaterial color="#0d1522" roughness={0.8} />
      </mesh>

      {/* Large Panoramic Command Display Wall */}
      <mesh position={[0, 2.45, -4.2]}>
        <planeGeometry args={[8.4, 4.1]} />
        <meshStandardMaterial
          map={wallTex}
          emissiveMap={wallTex}
          emissive="#ffffff"
          emissiveIntensity={0.85}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Curved / Angled Operator Consoles & Dual Monitors */}
      {[
        { pos: [-2.2, 0, -1.6], rotY: 0.22 },
        { pos: [0, 0, -1.9], rotY: 0 },
        { pos: [2.2, 0, -1.6], rotY: -0.22 },
      ].map((desk, idx) => (
        <group key={idx} position={desk.pos} rotation={[0, desk.rotY, 0]}>
          {/* Desk surface */}
          <RoundedBox args={[1.75, 0.08, 0.82]} radius={0.02} position={[0, 0.74, 0]}>
            <meshStandardMaterial color="#273244" roughness={0.5} />
          </RoundedBox>
          <mesh position={[-0.76, 0.37, 0]}>
            <boxGeometry args={[0.08, 0.74, 0.7]} />
            <meshStandardMaterial color="#1a222f" />
          </mesh>
          <mesh position={[0.76, 0.37, 0]}>
            <boxGeometry args={[0.08, 0.74, 0.7]} />
            <meshStandardMaterial color="#1a222f" />
          </mesh>
          {/* Dual Desk Monitors */}
          <mesh position={[-0.36, 1.05, -0.22]} rotation={[0, 0.14, 0]}>
            <boxGeometry args={[0.62, 0.38, 0.03]} />
            <meshStandardMaterial color="#0f172a" emissive="#1e40af" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0.36, 1.05, -0.22]} rotation={[0, -0.14, 0]}>
            <boxGeometry args={[0.62, 0.38, 0.03]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={rescueAcknowledged ? '#059669' : '#be123c'}
              emissiveIntensity={0.7}
            />
          </mesh>
        </group>
      ))}

      {/* 3 Rescue Operators Working at Consoles */}
      <RescueOperator position={[-2.15, 0, -0.95]} rotationY={Math.PI + 0.22} hairColor="#1b2232" offset={0.2} />
      <RescueOperator position={[0.0, 0, -1.25]} rotationY={Math.PI} hairColor="#2b211c" offset={1.7} />
      <RescueOperator position={[2.15, 0, -0.95]} rotationY={Math.PI - 0.22} hairColor="#16202e" offset={3.1} />
    </group>
  );
}

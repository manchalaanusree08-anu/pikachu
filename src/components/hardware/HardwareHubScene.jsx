import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { SIM_STATES } from '../../simulation/stateMachine';
import { ArduinoUnoQModel } from './ArduinoUnoQModel';
import { LoraModuleModel } from './LoraModuleModel';
import { EnvironmentalSensorsModel } from './EnvironmentalSensorsModel';
import { SatelliteModemModel } from './SatelliteModemModel';
import { SatelliteAntennaModel } from './SatelliteAntennaModel';
import { soundEngine } from '../../audio/soundEngine';

/**
 * Scene 3: Complete iTantra Edge HUB_A hardware enclosure with hinged clear cover,
 * realistic inter-module wiring (SPI, Sensor Harness, UART, RF Coax),
 * animated packet travel through the architecture, and clickable component hotspots.
 */
export function HardwareHubScene() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const scene3Time = useSimulationStore((s) => s.scene3Time);
  const simState = useSimulationStore((s) => s.simState);
  const selectedHardware = useSimulationStore((s) => s.selectedHardware);
  const selectHardware = useSimulationStore((s) => s.selectHardware);

  const doorRef = useRef();
  const signalPacketRef = useRef();

  // Physical curved wiring between hardware modules
  const wires = useMemo(() => {
    // 4 SPI wires: SX1262 LoRa -> Arduino UNO Q
    const spiColors = ['#22c55e', '#eab308', '#f97316', '#38bdf8'];
    const spiGeos = spiColors.map((_, idx) => {
      const yOff = 0.04 - idx * 0.012;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.165, 0.06 + yOff, 0.032),
        new THREE.Vector3(-0.13, 0.08 + yOff, 0.055),
        new THREE.Vector3(-0.075, 0.11 + yOff * 0.5, 0.042),
        new THREE.Vector3(-0.03 + idx * 0.01, 0.132, 0.034),
      ]);
      return { geo: new THREE.TubeGeometry(curve, 14, 0.0028, 6, false), color: spiColors[idx] };
    });

    // Sensor Harness: Environmental Sensors -> Arduino UNO Q Analog/I2C Header
    const sensorHarness = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.07, -0.13, 0.03),
        new THREE.Vector3(-0.03, -0.075, 0.046),
        new THREE.Vector3(0.015, -0.012, 0.035),
      ]),
      14,
      0.0045,
      6,
      false,
    );

    // Shielded UART Serial Cable: Arduino UNO Q -> Satellite Modem
    const uartCable = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.088, 0.034, 0.035),
        new THREE.Vector3(0.118, 0.028, 0.052),
        new THREE.Vector3(0.148, 0.03, 0.032),
      ]),
      14,
      0.005,
      6,
      false,
    );

    // Full internal packet route curve: LoRa Whip -> SX1262 -> SPI -> UNO Q -> UART -> Sat Modem -> Coax -> Sat Antenna
    const routeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.25, 0.42, 0.0), // LoRa whip tip
      new THREE.Vector3(-0.21, 0.08, 0.04), // SX1262
      new THREE.Vector3(-0.11, 0.12, 0.055), // SPI wires
      new THREE.Vector3(0.01, 0.06, 0.045), // Arduino UNO Q
      new THREE.Vector3(0.12, 0.03, 0.052), // UART cable
      new THREE.Vector3(0.22, 0.05, 0.048), // Satellite Modem
      new THREE.Vector3(0.24, 0.25, 0.025), // Coax feed
      new THREE.Vector3(0.16, 0.7, 0.0), // Satellite Antenna skyward
    ]);

    return { spiGeos, sensorHarness, uartCable, routeCurve };
  }, []);

  const packetTemp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    // Swing hinged transparent front cover open cleanly when entering Scene 3
    if (doorRef.current) {
      const targetRot = currentScene === 3 ? -1.85 : 0;
      doorRef.current.rotation.y = THREE.MathUtils.lerp(doorRef.current.rotation.y, targetRot, 0.08);
    }

    // Animate glowing packet moving step-by-step through the physical wiring in Scene 3
    if (signalPacketRef.current) {
      if (currentScene === 3 && scene3Time >= 2.5) {
        // Map scene3Time 2.5..24s across the full hardware architecture
        const p = THREE.MathUtils.clamp((scene3Time - 2.5) / 20.0, 0, 1);
        wires.routeCurve.getPointAt(p, packetTemp);
        signalPacketRef.current.position.copy(packetTemp);
        signalPacketRef.current.visible = true;
        signalPacketRef.current.scale.setScalar(1 + 0.25 * Math.sin(state.clock.elapsedTime * 10));
      } else {
        signalPacketRef.current.visible = false;
      }
    }
  });

  const handleSelect = (id) => {
    soundEngine.playUiTap();
    selectHardware(id);
  };

  const isLoraActive = currentScene === 3 && scene3Time < 12;
  const isUnoActive = currentScene === 3 && scene3Time >= 7 && scene3Time < 17;
  const isModemActive = currentScene === 3 && scene3Time >= 14;
  const isAntennaUplinking =
    simState === SIM_STATES.SATELLITE_CONNECTING || (currentScene === 3 && scene3Time >= 19);

  return (
    <group position={[0, 2.05, 0.14]}>
      {/* Internal Enclosure Work Light for crisp hardware detail */}
      {currentScene === 3 && (
        <pointLight position={[0, 0.12, 0.45]} color="#d8ebff" intensity={2.4} distance={2.5} />
      )}

      {/* Weatherproof Enclosure Back Shell + Anodized Aluminum Mounting Backplate */}
      <RoundedBox args={[0.78, 0.62, 0.14]} radius={0.02} position={[0, 0, -0.05]} castShadow receiveShadow>
        <meshStandardMaterial color="#cfd7e3" roughness={0.42} metalness={0.22} />
      </RoundedBox>
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[0.7, 0.54, 0.008]} />
        <meshStandardMaterial color="#2c3543" metalness={0.65} roughness={0.35} />
      </mesh>

      {/* LiFePO4 Backup Battery Pack & Power Bus (bottom right) */}
      <group position={[0.21, -0.17, 0.028]}>
        <RoundedBox args={[0.14, 0.095, 0.04]} radius={0.008}>
          <meshStandardMaterial color="#1b3a4b" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0.02, 0.021]}>
          <planeGeometry args={[0.11, 0.03]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
      </group>

      {/* Cable Glands on Top Roof */}
      {[-0.25, 0.24].map((x, idx) => (
        <mesh key={idx} position={[x, 0.32, 0]}>
          <cylinderGeometry args={[0.016, 0.02, 0.035, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
      ))}

      {/* Hinged Clear Polycarbonate Front Door */}
      <group ref={doorRef} position={[-0.38, 0, 0.05]}>
        <mesh position={[0.38, 0, 0]} renderOrder={4}>
          <boxGeometry args={[0.76, 0.6, 0.014]} />
          <meshPhysicalMaterial
            color="#d8ecff"
            transparent
            opacity={0.2}
            roughness={0.12}
            metalness={0.05}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Physical Inter-Component Wiring */}
      {wires.spiGeos.map((w, i) => (
        <mesh key={`spi-${i}`} geometry={w.geo}>
          <meshStandardMaterial color={w.color} roughness={0.4} />
        </mesh>
      ))}
      <mesh geometry={wires.sensorHarness}>
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
      <mesh geometry={wires.uartCable}>
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>

      {/* 5 Clickable Hardware Modules */}
      <ArduinoUnoQModel
        onSelect={handleSelect}
        selected={selectedHardware === 'unoq'}
        processing={isUnoActive}
      />
      <LoraModuleModel
        onSelect={handleSelect}
        selected={selectedHardware === 'lora'}
        active={isLoraActive}
      />
      <EnvironmentalSensorsModel
        onSelect={handleSelect}
        selected={selectedHardware === 'sensors'}
      />
      <SatelliteModemModel
        onSelect={handleSelect}
        selected={selectedHardware === 'modem'}
        active={isModemActive}
      />
      <SatelliteAntennaModel
        onSelect={handleSelect}
        selected={selectedHardware === 'antenna'}
        uplinking={isAntennaUplinking}
      />

      {/* Glowing Signal Packet Traveling Through Physical Wires */}
      <mesh ref={signalPacketRef} visible={false}>
        <sphereGeometry args={[0.022, 14, 14]} />
        <meshStandardMaterial
          color="#56ccf2"
          emissive="#56ccf2"
          emissiveIntensity={4.5}
          toneMapped={false}
        />
      </mesh>

      {/* Interactive 3D Hotspots in Scene 3 */}
      {currentScene === 3 && (
        <>
          <Html position={[-0.21, 0.14, 0.06]} center distanceFactor={1.45}>
            <button
              type="button"
              className="hw-hotspot"
              aria-label="Inspect SX1262 LoRa in 3D"
              data-active={selectedHardware === 'lora'}
              onClick={() => handleSelect('lora')}
            >
              SX1262 LoRa
            </button>
          </Html>
          <Html position={[0.0, 0.17, 0.06]} center distanceFactor={1.45}>
            <button
              type="button"
              className="hw-hotspot"
              aria-label="Inspect Arduino UNO Q in 3D"
              data-active={selectedHardware === 'unoq'}
              onClick={() => handleSelect('unoq')}
            >
              Arduino UNO Q
            </button>
          </Html>
          <Html position={[-0.08, -0.25, 0.06]} center distanceFactor={1.45}>
            <button
              type="button"
              className="hw-hotspot"
              aria-label="Inspect Sensors in 3D"
              data-active={selectedHardware === 'sensors'}
              onClick={() => handleSelect('sensors')}
            >
              Sensors
            </button>
          </Html>
          <Html position={[0.22, 0.16, 0.06]} center distanceFactor={1.45}>
            <button
              type="button"
              className="hw-hotspot"
              aria-label="Inspect Satellite Modem in 3D"
              data-active={selectedHardware === 'modem'}
              onClick={() => handleSelect('modem')}
            >
              Satellite Modem
            </button>
          </Html>
          <Html position={[0.16, 0.78, 0.06]} center distanceFactor={1.65}>
            <button
              type="button"
              className="hw-hotspot"
              aria-label="Inspect Sat Antenna in 3D"
              data-active={selectedHardware === 'antenna'}
              onClick={() => handleSelect('antenna')}
            >
              Sat Antenna
            </button>
          </Html>
        </>
      )}
    </group>
  );
}

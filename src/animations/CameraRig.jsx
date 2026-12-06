import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { SIM_STATES } from '../simulation/stateMachine';

const HUB_ORIGIN = new THREE.Vector3(7.2, 0.35, -9.8);
const HUB_ROT_Y = -0.42;
const HUB_AXIS = new THREE.Vector3(0, 1, 0);

function hubLocalToWorld(lx, ly, lz, out) {
  out.set(lx, ly, lz);
  out.applyAxisAngle(HUB_AXIS, HUB_ROT_Y);
  out.add(HUB_ORIGIN);
  return out;
}

/**
 * Smooth frame-rate independent exponential damping helper with exact convergence snap.
 */
function dampVec3(current, target, lambda, dt) {
  if (dt <= 0) return;
  const alpha = 1 - Math.exp(-lambda * dt);
  if (current.distanceToSquared(target) < 1e-6) {
    current.copy(target);
  } else {
    current.lerp(target, alpha);
  }
}

/**
 * Unified 9-scene cinematic camera controller.
 * Synchronizes world matrices before reading moving targets and settles cleanly
 * at stationary shots with zero artificial oscillation.
 */
export function CameraRig({ phoneRef }) {
  const { camera } = useThree();
  const currentScene = useSimulationStore((s) => s.currentScene);

  const lookTarget = useRef(new THREE.Vector3(0.2, 1.2, -2.5));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const tempLookStart = useMemo(() => new THREE.Vector3(), []);
  const tempClosePos = useMemo(() => new THREE.Vector3(), []);
  const phoneWorldPos = useMemo(() => new THREE.Vector3(), []);
  const phoneWorldQuat = useMemo(() => new THREE.Quaternion(), []);
  const phoneNormal = useMemo(() => new THREE.Vector3(), []);
  const phoneUp = useMemo(() => new THREE.Vector3(), []);
  const phoneRight = useMemo(() => new THREE.Vector3(), []);

  // Anchor camera cleanly when entering isolated spatial zones
  useEffect(() => {
    if (currentScene === 1) {
      const t = useSimulationStore.getState().sceneTime;
      if (t < 0.5) {
        camera.position.set(4.4, 4.8, 8.2);
        lookTarget.current.set(0.15, 1.1, -4.5);
        camera.lookAt(lookTarget.current);
      }
    } else if (currentScene === 4) {
      camera.position.set(0.5, 31.5, 4.5);
      lookTarget.current.set(0, 42, 0);
      camera.lookAt(lookTarget.current);
    } else if (currentScene === 5) {
      camera.position.set(53, 4.6, 8.8);
      lookTarget.current.set(60, 1.8, -0.5);
      camera.lookAt(lookTarget.current);
    } else if (currentScene === 6) {
      camera.position.set(-61.2, 2.25, 3.6);
      lookTarget.current.set(-60, 1.8, -3.5);
      camera.lookAt(lookTarget.current);
    } else if (currentScene === 7) {
      camera.position.set(11.0, 9.5, -14.0);
      lookTarget.current.set(4.5, 2.2, -5.5);
      camera.lookAt(lookTarget.current);
    }
  }, [currentScene, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = useSimulationStore.getState();

    // SCENE 1: Flood -> Character -> Smartphone Draw -> Rock-Steady Smartphone Angle
    if (state.currentScene === 1) {
      state.advanceScene1Time(dt);
      const t = useSimulationStore.getState().sceneTime;

      if (t < 7.5) {
        const p = THREE.MathUtils.smoothstep(t / 7.5, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(4.4, 1.65, p),
          THREE.MathUtils.lerp(4.8, 1.95, p),
          THREE.MathUtils.lerp(8.2, 2.45, p),
        );
        desiredLook.set(0.15, THREE.MathUtils.lerp(1.1, 1.58, p), THREE.MathUtils.lerp(-4.5, 0.25, p));
      } else if (t < 17.8) {
        const p = THREE.MathUtils.smoothstep((t - 7.5) / 4.2, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(1.65, -0.56, p),
          THREE.MathUtils.lerp(1.95, 1.8, p),
          THREE.MathUtils.lerp(2.45, -0.82, p),
        );
        desiredLook.set(0.14, THREE.MathUtils.lerp(1.58, 1.72, p), 0.3);
      } else {
        const p = THREE.MathUtils.smoothstep((t - 17.8) / 3.2, 0, 1);
        if (phoneRef?.current) {
          // Ensure world matrices reflect this frame's character update before reading
          phoneRef.current.updateWorldMatrix(true, false);
          phoneRef.current.getWorldPosition(phoneWorldPos);
          phoneRef.current.getWorldQuaternion(phoneWorldQuat);
          phoneNormal.set(0, 0, 1).applyQuaternion(phoneWorldQuat).normalize();
          phoneUp.set(0, 1, 0).applyQuaternion(phoneWorldQuat).normalize();
          phoneRight.set(1, 0, 0).applyQuaternion(phoneWorldQuat).normalize();

          tempClosePos
            .copy(phoneWorldPos)
            .addScaledVector(phoneNormal, 0.34)
            .addScaledVector(phoneRight, -0.05)
            .addScaledVector(phoneUp, 0.02);

          desiredPos.set(
            THREE.MathUtils.lerp(-0.56, tempClosePos.x, p),
            THREE.MathUtils.lerp(1.8, tempClosePos.y, p),
            THREE.MathUtils.lerp(-0.82, tempClosePos.z, p),
          );
          tempLookStart.set(0.14, 1.72, 0.3);
          desiredLook.lerpVectors(tempLookStart, phoneWorldPos, p);
        } else {
          desiredPos.set(-0.22, 1.78, 0.56);
          desiredLook.set(0.14, 1.68, 0.15);
        }
      }

      dampVec3(camera.position, desiredPos, 4.5, dt);
      dampVec3(lookTarget.current, desiredLook, 5.2, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 2: Camera Enters Physical Phone Screen -> Tracks LoRa Packet
    if (state.currentScene === 2 && phoneRef?.current) {
      phoneRef.current.updateWorldMatrix(true, false);
      phoneRef.current.getWorldPosition(phoneWorldPos);
      phoneRef.current.getWorldQuaternion(phoneWorldQuat);

      phoneNormal.set(0, 0, 1).applyQuaternion(phoneWorldQuat).normalize();
      phoneUp.set(0, 1, 0).applyQuaternion(phoneWorldQuat).normalize();

      if (state.simState === SIM_STATES.LORA_TRANSMITTING) {
        desiredPos.set(-1.1, 2.25, 2.1);
        desiredLook.set(4.2, 2.35, -5.8);
      } else {
        desiredPos
          .copy(phoneWorldPos)
          .addScaledVector(phoneNormal, 0.22)
          .addScaledVector(phoneUp, 0.004);
        desiredLook.copy(phoneWorldPos);
      }

      dampVec3(camera.position, desiredPos, 6.0, dt);
      dampVec3(lookTarget.current, desiredLook, 6.5, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 3: HUB_A Hardware Reveal -> UNO Q -> SX1262 -> Sensors -> Modem -> Antenna
    if (state.currentScene === 3) {
      state.advanceScene3Time(dt);
      const latest = useSimulationStore.getState();
      const t3 = latest.scene3Time;

      let focusKey = latest.selectedHardware;
      if (!focusKey || latest.autoFollowHardware) {
        if (t3 < 3.0) focusKey = 'enclosure';
        else if (t3 < 8.0) focusKey = 'lora';
        else if (t3 < 14.0) focusKey = 'unoq';
        else if (t3 < 18.5) focusKey = 'sensors';
        else if (t3 < 23.5) focusKey = 'modem';
        else focusKey = 'antenna';
      }

      if (focusKey === 'enclosure') {
        hubLocalToWorld(0.0, 2.15, 1.48, desiredPos);
        hubLocalToWorld(0.0, 2.05, 0.14, desiredLook);
      } else if (focusKey === 'lora') {
        hubLocalToWorld(-0.18, 2.15, 0.96, desiredPos);
        hubLocalToWorld(-0.16, 2.11, 0.16, desiredLook);
      } else if (focusKey === 'unoq') {
        hubLocalToWorld(0.0, 2.12, 0.92, desiredPos);
        hubLocalToWorld(0.0, 2.1, 0.16, desiredLook);
      } else if (focusKey === 'sensors') {
        hubLocalToWorld(-0.04, 1.92, 0.96, desiredPos);
        hubLocalToWorld(-0.05, 1.89, 0.16, desiredLook);
      } else if (focusKey === 'modem') {
        hubLocalToWorld(0.2, 2.12, 0.96, desiredPos);
        hubLocalToWorld(0.18, 2.1, 0.16, desiredLook);
      } else {
        hubLocalToWorld(-0.14, 2.48, 1.06, desiredPos);
        hubLocalToWorld(0.14, 2.86, 0.08, desiredLook);
      }

      dampVec3(camera.position, desiredPos, 4.4, dt);
      dampVec3(lookTarget.current, desiredLook, 4.8, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 4: Earth-to-Space Ascent & Smooth Settled Orbital Framing
    if (state.currentScene === 4) {
      state.advanceScene4Time(dt);
      const t4 = useSimulationStore.getState().scene4Time;
      const ascend = Math.min(t4 / 6.5, 1);
      const orbitGlide = THREE.MathUtils.smoothstep(Math.min(Math.max(0, t4 - 6.5) / 10.0, 1), 0, 1);
      const orbitAngle = orbitGlide * 0.36;

      if (ascend < 1) {
        const p = THREE.MathUtils.smoothstep(ascend, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(0.5, 0.0, p),
          THREE.MathUtils.lerp(31.5, 42.8, p),
          THREE.MathUtils.lerp(4.5, 8.6, p),
        );
        desiredLook.set(0, 42.0, 0);
      } else {
        desiredPos.set(Math.sin(orbitAngle) * 8.6, 42.9, Math.cos(orbitAngle) * 8.6);
        desiredLook.set(0, 42.0, 0);
      }

      dampVec3(camera.position, desiredPos, 3.6, dt);
      dampVec3(lookTarget.current, desiredLook, 4.2, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 5: Simulated Satellite Ground Gateway
    if (state.currentScene === 5) {
      state.advanceScene5Time(dt);
      const t5 = useSimulationStore.getState().scene5Time;
      const sweep = THREE.MathUtils.smoothstep(Math.min(t5 / 9.0, 1), 0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(53.0, 65.5, sweep),
        THREE.MathUtils.lerp(4.8, 3.2, sweep),
        THREE.MathUtils.lerp(8.8, 7.2, sweep),
      );
      desiredLook.set(60.5, 1.8, -0.4);
      dampVec3(camera.position, desiredPos, 3.6, dt);
      dampVec3(lookTarget.current, desiredLook, 4.2, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 6: Rescue Coordination Centre
    if (state.currentScene === 6) {
      state.advanceScene6Time(dt);
      const t6 = useSimulationStore.getState().scene6Time;
      const settle = THREE.MathUtils.smoothstep(Math.min(t6 / 5.5, 1), 0, 1);
      desiredPos.set(THREE.MathUtils.lerp(-61.2, -59.6, settle), 2.25, 3.45);
      desiredLook.set(-60, 1.75, -3.5);
      dampVec3(camera.position, desiredPos, 3.4, dt);
      dampVec3(lookTarget.current, desiredLook, 4.0, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 7: Return Acknowledgement Descends from Sky -> HUB_A -> LoRa -> Smartphone
    if (state.currentScene === 7) {
      state.advanceScene7Time(dt);
      const p = useSimulationStore.getState().returnAckProgress;
      desiredPos.set(
        THREE.MathUtils.lerp(11.5, -1.2, p),
        THREE.MathUtils.lerp(9.5, 2.1, p),
        THREE.MathUtils.lerp(-14.0, 2.4, p),
      );
      desiredLook.set(
        THREE.MathUtils.lerp(7.2, 0.2, p),
        THREE.MathUtils.lerp(2.8, 1.65, p),
        THREE.MathUtils.lerp(-9.6, 0.35, p),
      );
      dampVec3(camera.position, desiredPos, 4.2, dt);
      dampVec3(lookTarget.current, desiredLook, 4.8, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 8: Character Reads Relief Notification on Smartphone
    if (state.currentScene === 8) {
      state.advanceScene8Time(dt);
      const t8 = useSimulationStore.getState().scene8Time;
      const blend = THREE.MathUtils.smoothstep(Math.min(t8 / 4.5, 1), 0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(-0.42, -0.62, blend),
        THREE.MathUtils.lerp(1.88, 1.9, blend),
        THREE.MathUtils.lerp(-0.78, -1.02, blend),
      );
      desiredLook.set(0.16, 1.84, 0.35);
      dampVec3(camera.position, desiredPos, 4.2, dt);
      dampVec3(lookTarget.current, desiredLook, 4.8, dt);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 9: Rescue Boat Approaching Stranded Survivor + Crane Finale
    if (state.currentScene === 9) {
      state.advanceScene9Time(dt);
      const t9 = useSimulationStore.getState().scene9Time;
      const pull = THREE.MathUtils.smoothstep(Math.min(t9 / 11.0, 1), 0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(2.2, 4.4, pull),
        THREE.MathUtils.lerp(2.3, 4.4, pull),
        THREE.MathUtils.lerp(3.2, 7.4, pull),
      );
      desiredLook.set(-0.45, 1.1, -1.8);
      dampVec3(camera.position, desiredPos, 3.6, dt);
      dampVec3(lookTarget.current, desiredLook, 4.2, dt);
      camera.lookAt(lookTarget.current);
    }
  });

  return null;
}

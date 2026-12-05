import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useSimulationStore } from '../store/simulationStore';
import { SIM_STATES } from '../simulation/stateMachine';

const HUB_ORIGIN = new THREE.Vector3(7.2, 0.35, -9.8);
const HUB_ROT_Y = -0.42;

function hubLocalToWorld(lx, ly, lz, out) {
  out.set(lx, ly, lz);
  out.applyAxisAngle(new THREE.Vector3(0, 1, 0), HUB_ROT_Y);
  out.add(HUB_ORIGIN);
  return out;
}

/**
 * Unified 9-scene cinematic camera controller.
 */
export function CameraRig({ phoneRef }) {
  const { camera } = useThree();
  const currentScene = useSimulationStore((s) => s.currentScene);
  const sceneTime = useSimulationStore((s) => s.sceneTime);
  const scene3Time = useSimulationStore((s) => s.scene3Time);
  const scene4Time = useSimulationStore((s) => s.scene4Time);
  const scene5Time = useSimulationStore((s) => s.scene5Time);
  const scene6Time = useSimulationStore((s) => s.scene6Time);
  const scene7Time = useSimulationStore((s) => s.scene7Time);
  const scene8Time = useSimulationStore((s) => s.scene8Time);
  const scene9Time = useSimulationStore((s) => s.scene9Time);
  const returnAckProgress = useSimulationStore((s) => s.returnAckProgress);

  const simState = useSimulationStore((s) => s.simState);
  const selectedHardware = useSimulationStore((s) => s.selectedHardware);
  const autoFollowHardware = useSimulationStore((s) => s.autoFollowHardware);

  const advanceScene1Time = useSimulationStore((s) => s.advanceScene1Time);
  const advanceScene3Time = useSimulationStore((s) => s.advanceScene3Time);
  const advanceScene4Time = useSimulationStore((s) => s.advanceScene4Time);
  const advanceScene5Time = useSimulationStore((s) => s.advanceScene5Time);
  const advanceScene6Time = useSimulationStore((s) => s.advanceScene6Time);
  const advanceScene7Time = useSimulationStore((s) => s.advanceScene7Time);
  const advanceScene8Time = useSimulationStore((s) => s.advanceScene8Time);
  const advanceScene9Time = useSimulationStore((s) => s.advanceScene9Time);

  const lookTarget = useRef(new THREE.Vector3(0.2, 1.2, -2.5));
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const phoneWorldPos = useMemo(() => new THREE.Vector3(), []);
  const phoneWorldQuat = useMemo(() => new THREE.Quaternion(), []);
  const phoneNormal = useMemo(() => new THREE.Vector3(), []);
  const phoneUp = useMemo(() => new THREE.Vector3(), []);

  const zoomTweenState = useRef({ blend: 0 });
  useEffect(() => {
    zoomTweenState.current.blend = 0;
    gsap.to(zoomTweenState.current, {
      blend: 1,
      duration: 1.25,
      ease: 'power3.inOut',
    });

    // Hard-anchor camera near isolated world zones (Space=y42, Gateway=x60, RescueHQ=x-60) on scene entry
    if (currentScene === 4) {
      camera.position.set(0.5, 31.5, 4.5);
      lookTarget.current.set(0, 42, 0);
    } else if (currentScene === 5) {
      camera.position.set(53, 4.6, 8.8);
      lookTarget.current.set(60, 1.8, -0.5);
    } else if (currentScene === 6) {
      camera.position.set(-60, 2.35, 3.6);
      lookTarget.current.set(-60, 1.8, -3.5);
    } else if (currentScene === 7) {
      camera.position.set(11.0, 9.5, -14.0);
      lookTarget.current.set(4.5, 2.2, -5.5);
    }
  }, [currentScene, camera]);

  useFrame((state, delta) => {
    // SCENE 1: Flood -> Character -> Smartphone Draw & Two-Hand Use -> Phone Close-up
    if (currentScene === 1) {
      advanceScene1Time(delta);
      const t = sceneTime;

      if (t < 7.5) {
        const p = THREE.MathUtils.smoothstep(t / 7.5, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(4.4, 1.65, p),
          THREE.MathUtils.lerp(4.8, 1.95, p),
          THREE.MathUtils.lerp(8.2, 2.45, p),
        );
        desiredLook.set(0.15, THREE.MathUtils.lerp(1.1, 1.58, p), THREE.MathUtils.lerp(-4.5, 0.25, p));
      } else if (t < 18.2) {
        // Medium shot -> facial close-up -> pocket reach & smartphone draw visible in front
        const p = THREE.MathUtils.smoothstep((t - 7.5) / 4.2, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(1.65, -0.62, p),
          THREE.MathUtils.lerp(1.95, 1.82, p),
          THREE.MathUtils.lerp(2.45, -0.88, p),
        );
        desiredLook.set(0.14, THREE.MathUtils.lerp(1.58, 1.72, p), 0.32);
      } else {
        // Over-the-shoulder + hand-and-smartphone close-up
        const p = THREE.MathUtils.smoothstep((t - 18.2) / 3.8, 0, 1);
        if (phoneRef?.current) {
          phoneRef.current.getWorldPosition(phoneWorldPos);
        } else {
          phoneWorldPos.set(0.14, 1.68, 0.15);
        }
        desiredPos.set(
          THREE.MathUtils.lerp(-0.62, -0.28, p),
          THREE.MathUtils.lerp(1.82, 1.9, p),
          THREE.MathUtils.lerp(-0.88, 0.84, p),
        );
        desiredLook.lerpVectors(new THREE.Vector3(0.14, 1.72, 0.32), phoneWorldPos, p);
      }

      desiredPos.x += Math.sin(state.clock.elapsedTime * 1.05) * 0.008;
      desiredPos.y += Math.cos(state.clock.elapsedTime * 0.8) * 0.006;

      camera.position.lerp(desiredPos, 0.07);
      lookTarget.current.lerp(desiredLook, 0.08);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 2: Camera Enters Physical Phone Screen -> Tracks LoRa Packet
    if (currentScene === 2 && phoneRef?.current) {
      phoneRef.current.getWorldPosition(phoneWorldPos);
      phoneRef.current.getWorldQuaternion(phoneWorldQuat);

      phoneNormal.set(0, 0, 1).applyQuaternion(phoneWorldQuat).normalize();
      phoneUp.set(0, 1, 0).applyQuaternion(phoneWorldQuat).normalize();

      if (simState === SIM_STATES.LORA_TRANSMITTING) {
        desiredPos.set(-1.1, 2.25, 2.1);
        desiredLook.set(4.2, 2.35, -5.8);
      } else {
        // Tight zoom directly up to physical smartphone display
        desiredPos
          .copy(phoneWorldPos)
          .addScaledVector(phoneNormal, 0.24)
          .addScaledVector(phoneUp, 0.005);
        desiredLook.copy(phoneWorldPos);
      }

      const lerpAlpha = 0.1 + 0.08 * zoomTweenState.current.blend;
      camera.position.lerp(desiredPos, lerpAlpha);
      lookTarget.current.lerp(desiredLook, lerpAlpha + 0.02);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 3: HUB_A Hardware Reveal -> UNO Q -> SX1262 -> Sensors -> Modem -> Antenna
    if (currentScene === 3) {
      advanceScene3Time(delta);

      let focusKey = selectedHardware;
      if (!focusKey || autoFollowHardware) {
        if (scene3Time < 3.0) focusKey = 'enclosure';
        else if (scene3Time < 8.0) focusKey = 'lora';
        else if (scene3Time < 14.0) focusKey = 'unoq';
        else if (scene3Time < 18.5) focusKey = 'sensors';
        else if (scene3Time < 23.5) focusKey = 'modem';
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

      const lerpAlpha = 0.065 + 0.04 * zoomTweenState.current.blend;
      camera.position.lerp(desiredPos, lerpAlpha);
      lookTarget.current.lerp(desiredLook, lerpAlpha + 0.015);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 4: Earth-to-Space Ascent & Orbiting LEO Constellation
    if (currentScene === 4) {
      advanceScene4Time(delta);
      const ascend = Math.min(scene4Time / 6.5, 1);
      const orbitAngle = Math.max(0, scene4Time - 6.5) * 0.06;

      if (ascend < 1) {
        const p = THREE.MathUtils.smoothstep(ascend, 0, 1);
        desiredPos.set(
          THREE.MathUtils.lerp(0.5, 0.0, p),
          THREE.MathUtils.lerp(31.5, 43.2, p),
          THREE.MathUtils.lerp(4.5, 7.6, p),
        );
        desiredLook.set(0, 42.0, 0);
      } else {
        desiredPos.set(Math.sin(orbitAngle) * 7.6, 43.4, Math.cos(orbitAngle) * 7.6);
        desiredLook.set(0, 42.0, 0);
      }

      camera.position.lerp(desiredPos, 0.05);
      lookTarget.current.lerp(desiredLook, 0.06);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 5: Simulated Satellite Ground Gateway
    if (currentScene === 5) {
      advanceScene5Time(delta);
      const sweep = Math.min(scene5Time / 9.0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(53.0, 65.5, sweep),
        THREE.MathUtils.lerp(4.8, 3.2, sweep),
        THREE.MathUtils.lerp(8.8, 7.2, sweep),
      );
      desiredLook.set(60.5, 1.8, -0.4);
      camera.position.lerp(desiredPos, 0.05);
      lookTarget.current.lerp(desiredLook, 0.06);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 6: Rescue Coordination Centre
    if (currentScene === 6) {
      advanceScene6Time(delta);
      const pan = Math.sin(scene6Time * 0.25) * 1.1;
      desiredPos.set(-60 + pan, 2.25, 3.4);
      desiredLook.set(-60, 1.75, -3.5);
      camera.position.lerp(desiredPos, 0.05);
      lookTarget.current.lerp(desiredLook, 0.06);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 7: Return Acknowledgement Descends from Sky -> HUB_A -> LoRa -> Smartphone
    if (currentScene === 7) {
      advanceScene7Time(delta);
      const p = returnAckProgress;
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
      camera.position.lerp(desiredPos, 0.06);
      lookTarget.current.lerp(desiredLook, 0.07);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 8: Character Reads Relief Notification on Smartphone
    if (currentScene === 8) {
      advanceScene8Time(delta);
      const blend = Math.min(scene8Time / 5.0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(-0.42, -0.68, blend),
        THREE.MathUtils.lerp(1.88, 1.92, blend),
        THREE.MathUtils.lerp(-0.78, -1.05, blend),
      );
      desiredLook.set(0.16, 1.84, 0.35);
      camera.position.lerp(desiredPos, 0.06);
      lookTarget.current.lerp(desiredLook, 0.07);
      camera.lookAt(lookTarget.current);
      return;
    }

    // SCENE 9: Rescue Boat Approaching Stranded Survivor + Crane Finale
    if (currentScene === 9) {
      advanceScene9Time(delta);
      const pull = Math.min(scene9Time / 11.0, 1);
      desiredPos.set(
        THREE.MathUtils.lerp(2.2, 4.4, pull),
        THREE.MathUtils.lerp(2.3, 4.4, pull),
        THREE.MathUtils.lerp(3.2, 7.4, pull),
      );
      desiredLook.set(-0.45, 1.1, -1.8);
      camera.position.lerp(desiredPos, 0.05);
      lookTarget.current.lerp(desiredLook, 0.06);
      camera.lookAt(lookTarget.current);
    }
  });

  return null;
}

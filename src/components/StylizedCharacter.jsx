import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { Smartphone3D } from './Smartphone3D';
import { soundEngine } from '../audio/soundEngine';
import {
  createAnimeEyeTexture,
  createAnimeGradientMap,
  createHairStrandGeometry,
  createRainJacketTexture,
  createSculptedAnimeHeadGeometry,
  createSculptedTorsoGeometry,
} from '../assets/animeCharacterBuilder';

/**
 * Human-proportioned 3D anime film character (~1.74m tall, 1:7.2 head ratio)
 * wearing a detailed wet waterproof rescue parka, reflective safety strips,
 * cargo trousers, waterproof boots, and field backpack.
 */
export const StylizedCharacter = React.forwardRef(function StylizedCharacter({ phoneRef }, ref) {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const currentScene = useSimulationStore((s) => s.currentScene);
  const phoneTakenOut = useSimulationStore((s) => s.phoneTakenOut);

  const rootRef = useRef();
  const pelvisRef = useRef();
  const torsoRef = useRef();
  const neckRef = useRef();
  const headRef = useRef();
  const leftEyebrowRef = useRef();
  const rightEyebrowRef = useRef();
  const leftEyelidRef = useRef();
  const rightEyelidRef = useRef();
  const mouthRef = useRef();
  const bangsGroupRef = useRef();
  const backHairGroupRef = useRef();

  const leftShoulderRef = useRef();
  const leftElbowRef = useRef();
  const rightShoulderRef = useRef();
  const rightElbowRef = useRef();
  const rightWristRef = useRef();

  const leftHipRef = useRef();
  const leftKneeRef = useRef();
  const rightHipRef = useRef();
  const rightKneeRef = useRef();
  const phoneMountRef = useRef();

  const buzzPlayedRef = useRef(false);
  const phoneDrawBlend = useRef(0);
  const blinkTimer = useRef(2.2);

  // Build sculpted geometries & anime film textures once
  const {
    gradientMap,
    eyeTex,
    jacketTex,
    headGeo,
    torsoGeo,
    bangStrands,
    sideStrands,
    backStrands,
  } = useMemo(() => {
    const gMap = createAnimeGradientMap();
    const eTex = createAnimeEyeTexture();
    const jTex = createRainJacketTexture();
    const hGeo = createSculptedAnimeHeadGeometry();
    const tGeo = createSculptedTorsoGeometry();

    // Front windswept anime bangs
    const bangs = [
      createHairStrandGeometry(
        [
          new THREE.Vector3(0.0, 0.115, 0.03),
          new THREE.Vector3(0.015, 0.095, 0.095),
          new THREE.Vector3(0.028, 0.042, 0.112),
          new THREE.Vector3(0.012, 0.006, 0.106),
        ],
        0.024,
        0.08,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(-0.02, 0.112, 0.035),
          new THREE.Vector3(-0.038, 0.088, 0.092),
          new THREE.Vector3(-0.048, 0.035, 0.105),
          new THREE.Vector3(-0.032, 0.002, 0.098),
        ],
        0.022,
        0.08,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(0.03, 0.108, 0.03),
          new THREE.Vector3(0.056, 0.082, 0.085),
          new THREE.Vector3(0.068, 0.028, 0.092),
          new THREE.Vector3(0.056, -0.004, 0.086),
        ],
        0.021,
        0.08,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(-0.045, 0.102, 0.025),
          new THREE.Vector3(-0.072, 0.072, 0.074),
          new THREE.Vector3(-0.082, 0.018, 0.078),
          new THREE.Vector3(-0.068, -0.012, 0.072),
        ],
        0.02,
        0.1,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(0.01, 0.122, 0.01),
          new THREE.Vector3(-0.01, 0.108, 0.086),
          new THREE.Vector3(-0.016, 0.058, 0.112),
          new THREE.Vector3(-0.005, 0.022, 0.108),
        ],
        0.018,
        0.06,
      ),
    ];

    // Cheek-framing side locks
    const sides = [
      createHairStrandGeometry(
        [
          new THREE.Vector3(0.068, 0.085, 0.01),
          new THREE.Vector3(0.092, 0.032, 0.045),
          new THREE.Vector3(0.086, -0.035, 0.052),
          new THREE.Vector3(0.066, -0.085, 0.045),
        ],
        0.021,
        0.08,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(-0.068, 0.085, 0.01),
          new THREE.Vector3(-0.092, 0.032, 0.045),
          new THREE.Vector3(-0.086, -0.035, 0.052),
          new THREE.Vector3(-0.066, -0.085, 0.045),
        ],
        0.021,
        0.08,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(0.078, 0.068, -0.025),
          new THREE.Vector3(0.096, 0.01, -0.005),
          new THREE.Vector3(0.088, -0.055, 0.008),
          new THREE.Vector3(0.068, -0.098, 0.012),
        ],
        0.019,
        0.09,
      ),
      createHairStrandGeometry(
        [
          new THREE.Vector3(-0.078, 0.068, -0.025),
          new THREE.Vector3(-0.096, 0.01, -0.005),
          new THREE.Vector3(-0.088, -0.055, 0.008),
          new THREE.Vector3(-0.068, -0.098, 0.012),
        ],
        0.019,
        0.09,
      ),
    ];

    // Layered back & nape strands
    const backs = [];
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.28;
      const x = Math.sin(ang) * 0.082;
      const z = -Math.cos(ang) * 0.094;
      backs.push(
        createHairStrandGeometry(
          [
            new THREE.Vector3(x * 0.55, 0.105, z * 0.55 - 0.01),
            new THREE.Vector3(x * 1.04, 0.04, z * 1.08),
            new THREE.Vector3(x * 1.08, -0.045, z * 1.12),
            new THREE.Vector3(x * 0.92, -0.105, z * 0.98),
          ],
          0.026,
          0.12,
        ),
      );
    }

    return {
      gradientMap: gMap,
      eyeTex: eTex,
      jacketTex: jTex,
      headGeo: hGeo,
      torsoGeo: tGeo,
      bangStrands: bangs,
      sideStrands: sides,
      backStrands: backs,
    };
  }, []);

  useEffect(() => {
    if (!phoneTakenOut) {
      buzzPlayedRef.current = false;
    }
  }, [phoneTakenOut]);

  useFrame((state, delta) => {
    const dt = isPlaying ? Math.min(delta, 0.05) : 0;
    const t = state.clock.elapsedTime;
    const storeState = useSimulationStore.getState();
    const sceneTime = storeState.sceneTime;

    // Only show character in outdoor flood scenes (Scenes 1, 2, 8, 9)
    const isOutdoorScene = currentScene === 1 || currentScene === 2 || currentScene >= 8;
    if (rootRef.current) {
      rootRef.current.visible = isOutdoorScene;
    }
    if (!isOutdoorScene) return;

    if (phoneTakenOut && !buzzPlayedRef.current) {
      buzzPlayedRef.current = true;
      soundEngine.playPhoneBuzz();
    }

    // Walk cautiously forward along the elevated causeway island (0..7.5s) then stop before floodwater
    const walkProgress = currentScene === 1 ? Math.min(sceneTime / 7.5, 1) : 1;
    const isWalking = currentScene === 1 && walkProgress < 1 && isPlaying;
    const gaitPhase = t * 4.6;
    const stride = isWalking ? Math.sin(gaitPhase) * 0.34 * (1 - walkProgress * 0.35) : 0;

    if (rootRef.current) {
      const zPos = THREE.MathUtils.lerp(1.35, 0.38, THREE.MathUtils.smoothstep(walkProgress, 0, 1));
      const xPos = THREE.MathUtils.lerp(0.32, 0.16, THREE.MathUtils.smoothstep(walkProgress, 0, 1));
      rootRef.current.position.set(xPos, 0.28, zPos);
      rootRef.current.rotation.y = Math.PI - 0.18;
    }

    // Stabilize body sway when locked onto phone screen (Scene 1 close-up, Scene 2, Scene 8)
    const phoneFocusStable =
      currentScene === 2 || currentScene === 8 || (currentScene === 1 && sceneTime >= 17.8);
    const isRelieved = currentScene >= 8;

    if (pelvisRef.current) {
      const bob = isWalking
        ? Math.abs(Math.sin(gaitPhase)) * 0.028
        : phoneFocusStable
          ? 0
          : Math.sin(t * 1.9) * 0.004;
      pelvisRef.current.position.y = 0.9 + bob;
      pelvisRef.current.rotation.z = isWalking
        ? Math.sin(gaitPhase) * 0.035
        : phoneFocusStable
          ? 0
          : Math.sin(t * 0.7) * 0.01;
      pelvisRef.current.rotation.y = isWalking ? Math.cos(gaitPhase) * 0.05 : 0;
    }

    // Leg & knee articulation
    if (leftHipRef.current && leftKneeRef.current && rightHipRef.current && rightKneeRef.current) {
      leftHipRef.current.rotation.x = THREE.MathUtils.lerp(leftHipRef.current.rotation.x, isWalking ? stride : -0.05, 0.12);
      leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(
        leftKneeRef.current.rotation.x,
        isWalking ? Math.max(0, -stride * 1.25) : 0.08,
        0.12,
      );
      rightHipRef.current.rotation.x = THREE.MathUtils.lerp(rightHipRef.current.rotation.x, isWalking ? -stride : 0.06, 0.12);
      rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(
        rightKneeRef.current.rotation.x,
        isWalking ? Math.max(0, stride * 1.25) : 0.04,
        0.12,
      );
    }

    // Chest breathing + concerned lean vs relieved upright posture
    if (torsoRef.current) {
      const breathRate = isRelieved ? 1.6 : 2.1;
      const breath = phoneFocusStable ? 0 : Math.sin(t * breathRate) * (isRelieved ? 0.015 : 0.011);
      const targetLean = isRelieved ? -0.02 : phoneTakenOut ? 0.07 : 0.04;
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targetLean + breath, 0.08);
      torsoRef.current.rotation.z = phoneFocusStable ? 0 : Math.sin(t * 0.9) * 0.008;
    }

    // Expressive head acting: scan flood -> glance to pocket -> inspect phone -> look up in relief
    if (headRef.current) {
      let targetYaw = 0;
      let targetPitch = 0;
      if (currentScene === 1) {
        if (sceneTime < 13.5) {
          targetYaw = Math.sin(t * 0.85) * 0.44;
          targetPitch = 0.08 + Math.sin(t * 0.55) * 0.08;
        } else if (sceneTime < 15.8) {
          // Glances down toward right jacket pocket before reaching in
          targetYaw = -0.32;
          targetPitch = 0.32;
        } else if (sceneTime < 22.0) {
          // Looks intently down at the drawn smartphone
          targetYaw = -0.06;
          targetPitch = 0.34;
        } else {
          // Glances hopefully toward HUB_A mast then back to screen
          const glance = Math.sin((sceneTime - 22) * 0.65) > 0.35 ? 1 : 0;
          targetYaw = glance ? -0.45 : -0.06;
          targetPitch = glance ? 0.02 : 0.3;
        }
      } else if (currentScene === 8) {
        // Reads acknowledgement on phone, then lifts head with relief
        targetYaw = -0.05;
        targetPitch = 0.22;
      } else if (currentScene === 9) {
        // Looks out across floodwater toward the approaching rescue boat
        targetYaw = 0.14;
        targetPitch = -0.04;
      } else {
        targetYaw = -0.08;
        targetPitch = 0.28;
      }
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetYaw, 0.075);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetPitch, 0.075);
    }

    // Facial expressions: worried brow frown (Scenes 1-2) -> relieved raised arch (Scenes 8-9)
    if (leftEyebrowRef.current && rightEyebrowRef.current) {
      const browTilt = isRelieved ? 0.12 : -0.24;
      leftEyebrowRef.current.rotation.z = THREE.MathUtils.lerp(leftEyebrowRef.current.rotation.z, browTilt, 0.08);
      rightEyebrowRef.current.rotation.z = THREE.MathUtils.lerp(rightEyebrowRef.current.rotation.z, -browTilt, 0.08);
      const browY = isRelieved ? 0.033 : 0.029;
      leftEyebrowRef.current.position.y = THREE.MathUtils.lerp(leftEyebrowRef.current.position.y, browY, 0.08);
      rightEyebrowRef.current.position.y = THREE.MathUtils.lerp(rightEyebrowRef.current.position.y, browY, 0.08);
    }
    if (mouthRef.current) {
      mouthRef.current.scale.x = isRelieved ? 1.25 : currentScene === 1 && sceneTime > 11 ? 0.85 : 1.0;
    }

    // Natural eye blink
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkTimer.current = 2.6 + Math.random() * 2.5;
    }
    const blinkClose = blinkTimer.current < 0.13 ? 1 : 0;
    if (leftEyelidRef.current && rightEyelidRef.current) {
      leftEyelidRef.current.scale.y = THREE.MathUtils.lerp(leftEyelidRef.current.scale.y, blinkClose ? 1.0 : 0.05, 0.45);
      rightEyelidRef.current.scale.y = THREE.MathUtils.lerp(rightEyelidRef.current.scale.y, blinkClose ? 1.0 : 0.05, 0.45);
    }

    // Hair strands swaying in storm wind
    if (bangsGroupRef.current) {
      bangsGroupRef.current.rotation.z = Math.sin(t * 4.2) * 0.035 + 0.02;
      bangsGroupRef.current.rotation.x = Math.cos(t * 3.4) * 0.025;
    }
    if (backHairGroupRef.current) {
      backHairGroupRef.current.rotation.z = Math.sin(t * 3.8 + 0.8) * 0.045 + 0.03;
      backHairGroupRef.current.rotation.x = 0.06 + Math.sin(t * 4.5) * 0.03;
    }

    // Left arm: shields rain (8..13.5s), taps edge near bottom of phone (18..21.5s) without covering screen
    if (leftShoulderRef.current && leftElbowRef.current) {
      const shield = currentScene === 1 && sceneTime > 8.0 && sceneTime < 13.5;
      const tapPhone = currentScene === 1 && sceneTime >= 18.2 && sceneTime <= 21.5;
      const tapPulse = tapPhone ? Math.sin(t * 4.2) * 0.05 : 0;

      let lShoulderX = stride * 0.45;
      let lShoulderZ = 0.1;
      let lElbowX = -0.18;
      let lElbowY = 0;

      if (shield) {
        lShoulderX = -1.05;
        lShoulderZ = 0.24;
        lElbowX = -1.22;
      } else if (tapPhone) {
        // Reaches near lower edge without obstructing display
        lShoulderX = -0.44 + tapPulse;
        lShoulderZ = -0.24;
        lElbowX = -1.02 - tapPulse;
        lElbowY = -0.42;
      }

      leftShoulderRef.current.rotation.x = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.x, lShoulderX, 0.08);
      leftShoulderRef.current.rotation.z = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.z, lShoulderZ, 0.08);
      leftElbowRef.current.rotation.x = THREE.MathUtils.lerp(leftElbowRef.current.rotation.x, lElbowX, 0.08);
      leftElbowRef.current.rotation.y = THREE.MathUtils.lerp(leftElbowRef.current.rotation.y, lElbowY, 0.08);
    }

    // Right arm: pocket reach (13.8..16s) -> raises phone squarely to chest/eye view for clear reading
    const reachingPocket = currentScene === 1 && sceneTime >= 13.8 && sceneTime < 16.0;
    const holdPhone = (phoneTakenOut && currentScene <= 2) || currentScene === 8;
    const targetDraw = holdPhone ? 1 : 0;
    phoneDrawBlend.current = THREE.MathUtils.lerp(phoneDrawBlend.current, targetDraw, 0.08);
    const draw = phoneDrawBlend.current;

    if (rightShoulderRef.current && rightElbowRef.current && rightWristRef.current) {
      let rShoulderX = THREE.MathUtils.lerp(-stride * 0.45, -0.74, draw);
      let rShoulderZ = THREE.MathUtils.lerp(-0.1, 0.14, draw);
      let rElbowX = THREE.MathUtils.lerp(-0.18, -1.22, draw);
      let rElbowY = THREE.MathUtils.lerp(0, 0.22, draw);
      let rWristX = THREE.MathUtils.lerp(0, 0.1, draw);

      if (reachingPocket) {
        rShoulderX = 0.22;
        rShoulderZ = -0.18;
        rElbowX = -0.78;
        rElbowY = 0.08;
        rWristX = -0.15;
      }

      rightShoulderRef.current.rotation.x = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.x, rShoulderX, 0.11);
      rightShoulderRef.current.rotation.z = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.z, rShoulderZ, 0.11);
      rightElbowRef.current.rotation.x = THREE.MathUtils.lerp(rightElbowRef.current.rotation.x, rElbowX, 0.11);
      rightElbowRef.current.rotation.y = THREE.MathUtils.lerp(rightElbowRef.current.rotation.y, rElbowY, 0.11);
      rightWristRef.current.rotation.x = THREE.MathUtils.lerp(rightWristRef.current.rotation.x, rWristX, 0.11);
    }

    if (phoneMountRef.current) {
      const vib =
        phoneTakenOut && sceneTime >= 16 && sceneTime < 17.5
          ? Math.sin(t * 58) * 0.003
          : 0;
      phoneMountRef.current.position.x = 0.036 + vib;
      phoneMountRef.current.visible = draw > 0.12 || reachingPocket;
    }
  });

  React.useImperativeHandle(ref, () => rootRef.current);

  const skinColor = '#f4c7ad';
  const hairColor = '#1b2232';
  const trouserColor = '#202938';
  const bootColor = '#12161f';

  return (
    <group ref={rootRef} position={[0.32, 0.28, 1.35]}>
      {/* Pelvis / Hip Hub */}
      <group ref={pelvisRef} position={[0, 0.9, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.145, 0.155, 0.14, 18]} />
          <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
        </mesh>

        {/* Left Leg (Thigh -> Knee -> Calf -> Waterproof Boot) */}
        <group ref={leftHipRef} position={[0.088, -0.04, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.058, 0.4, 14]} />
            <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.4, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.057, 12, 10]} />
              <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.056, 0.046, 0.35, 14]} />
              <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
            </mesh>
            {/* Waterproof ankle boot */}
            <mesh position={[0, -0.37, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.05, 0.12, 14]} />
              <meshStandardMaterial color={bootColor} roughness={0.32} metalness={0.15} />
            </mesh>
            <RoundedBox args={[0.092, 0.068, 0.21]} radius={0.024} position={[0, -0.43, 0.045]} castShadow>
              <meshStandardMaterial color={bootColor} roughness={0.28} metalness={0.18} />
            </RoundedBox>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightHipRef} position={[-0.088, -0.04, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.058, 0.4, 14]} />
            <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.4, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.057, 12, 10]} />
              <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0, -0.18, 0]} castShadow>
              <cylinderGeometry args={[0.056, 0.046, 0.35, 14]} />
              <meshToonMaterial color={trouserColor} gradientMap={gradientMap} />
            </mesh>
            <mesh position={[0, -0.37, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.05, 0.12, 14]} />
              <meshStandardMaterial color={bootColor} roughness={0.32} metalness={0.15} />
            </mesh>
            <RoundedBox args={[0.092, 0.068, 0.21]} radius={0.024} position={[0, -0.43, 0.045]} castShadow>
              <meshStandardMaterial color={bootColor} roughness={0.28} metalness={0.18} />
            </RoundedBox>
          </group>
        </group>

        {/* Sculpted Upper Body & Tailored Waterproof Rescue Parka */}
        <group ref={torsoRef} position={[0, 0.05, 0]}>
          <mesh geometry={torsoGeo} position={[0, 0.24, 0]} castShadow>
            <meshStandardMaterial
              map={jacketTex}
              roughness={0.28}
              metalness={0.12}
            />
          </mesh>

          {/* Central Waterproof Zipper Placket */}
          <mesh position={[0, 0.24, 0.116]}>
            <boxGeometry args={[0.024, 0.48, 0.012]} />
            <meshStandardMaterial color="#0f1724" roughness={0.4} metalness={0.3} />
          </mesh>

          {/* High-Visibility Amber & Silver Reflective Safety Strips */}
          <mesh position={[0, 0.34, 0.002]}>
            <cylinderGeometry args={[0.188, 0.178, 0.036, 24, 1, true]} />
            <meshStandardMaterial
              color="#ebb86c"
              emissive="#8a5a18"
              emissiveIntensity={0.25}
              roughness={0.25}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.11, 0.002]}>
            <cylinderGeometry args={[0.16, 0.166, 0.024, 24, 1, true]} />
            <meshStandardMaterial
              color="#cbd5e1"
              emissive="#475569"
              emissiveIntensity={0.22}
              roughness={0.22}
              metalness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* High-collar storm neckguard + draped lowered hood */}
          <mesh position={[0, 0.485, 0.005]} castShadow>
            <cylinderGeometry args={[0.088, 0.105, 0.075, 20, 1, true]} />
            <meshStandardMaterial color="#16283e" roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <RoundedBox args={[0.2, 0.1, 0.12]} radius={0.04} position={[0, 0.46, -0.1]} rotation={[-0.25, 0, 0]} castShadow>
            <meshStandardMaterial color="#16283e" roughness={0.34} />
          </RoundedBox>

          {/* Detailed Emergency Field Backpack + Shoulder Straps */}
          <RoundedBox args={[0.25, 0.35, 0.13]} radius={0.045} position={[0, 0.25, -0.155]} castShadow>
            <meshStandardMaterial color="#27313f" roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.19, 0.032, 0.14]} radius={0.01} position={[0, 0.33, -0.16]}>
            <meshStandardMaterial color="#e1495b" roughness={0.35} />
          </RoundedBox>
          {/* Backpack front straps hugging jacket shoulders cleanly */}
          <mesh position={[0.088, 0.31, -0.025]} rotation={[0.06, 0, 0]}>
            <boxGeometry args={[0.028, 0.32, 0.145]} />
            <meshStandardMaterial color="#18202c" roughness={0.6} />
          </mesh>
          <mesh position={[-0.088, 0.31, -0.025]} rotation={[0.06, 0, 0]}>
            <boxGeometry args={[0.028, 0.32, 0.145]} />
            <meshStandardMaterial color="#18202c" roughness={0.6} />
          </mesh>

          {/* Natural Neck & Sculpted Anime Film Head */}
          <group ref={neckRef} position={[0, 0.49, 0.008]}>
            <mesh position={[0, 0.045, 0]} castShadow>
              <cylinderGeometry args={[0.043, 0.052, 0.1, 14]} />
              <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
            </mesh>

            <group ref={headRef} position={[0, 0.165, 0.008]}>
              {/* Sculpted human anime head (castShadow without self-shadow acne flicker) */}
              <mesh geometry={headGeo} castShadow receiveShadow={false}>
                <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
              </mesh>

              {/* Ears */}
              <mesh position={[0.093, -0.01, -0.006]} rotation={[0, 0.18, 0]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshToonMaterial color="#eab79b" gradientMap={gradientMap} />
              </mesh>
              <mesh position={[-0.093, -0.01, -0.006]} rotation={[0, -0.18, 0]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshToonMaterial color="#eab79b" gradientMap={gradientMap} />
              </mesh>

              {/* Layered Expressive Anime Eyes (clean depth separation prevents Z-fighting) */}
              <group position={[0.037, 0.004, 0.093]} rotation={[0, 0.16, 0]}>
                <mesh>
                  <planeGeometry args={[0.034, 0.027]} />
                  <meshBasicMaterial map={eyeTex} />
                </mesh>
                <mesh ref={leftEyelidRef} position={[0, 0.011, 0.0035]}>
                  <planeGeometry args={[0.035, 0.026]} />
                  <meshToonMaterial color="#eab79b" gradientMap={gradientMap} polygonOffset polygonOffsetFactor={-1} />
                </mesh>
              </group>

              <group position={[-0.037, 0.004, 0.093]} rotation={[0, -0.16, 0]}>
                <mesh>
                  <planeGeometry args={[0.034, 0.027]} />
                  <meshBasicMaterial map={eyeTex} />
                </mesh>
                <mesh ref={rightEyelidRef} position={[0, 0.011, 0.0035]}>
                  <planeGeometry args={[0.035, 0.026]} />
                  <meshToonMaterial color="#eab79b" gradientMap={gradientMap} polygonOffset polygonOffsetFactor={-1} />
                </mesh>
              </group>

              {/* Expressive Arched Eyebrows */}
              <mesh ref={leftEyebrowRef} position={[0.037, 0.029, 0.098]} rotation={[0, 0.14, -0.22]}>
                <boxGeometry args={[0.032, 0.0045, 0.005]} />
                <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
              </mesh>
              <mesh ref={rightEyebrowRef} position={[-0.037, 0.029, 0.098]} rotation={[0, -0.14, 0.22]}>
                <boxGeometry args={[0.032, 0.0045, 0.005]} />
                <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
              </mesh>

              {/* Subtle Expressive Mouth */}
              <mesh ref={mouthRef} position={[0, -0.056, 0.091]}>
                <boxGeometry args={[0.022, 0.0045, 0.005]} />
                <meshBasicMaterial color="#9e5e52" />
              </mesh>

              {/* Fitted Hair Cranium Cap + 16 Sculpted Tapered Hair Strands */}
              <mesh position={[0, 0.032, -0.012]} scale={[0.92, 1.06, 0.96]} castShadow>
                <sphereGeometry args={[0.108, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
                <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
              </mesh>

              <group ref={bangsGroupRef}>
                {bangStrands.map((geo, idx) => (
                  <mesh key={`bang-${idx}`} geometry={geo} castShadow>
                    <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
                  </mesh>
                ))}
                {sideStrands.map((geo, idx) => (
                  <mesh key={`side-${idx}`} geometry={geo} castShadow>
                    <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
                  </mesh>
                ))}
              </group>

              <group ref={backHairGroupRef}>
                {backStrands.map((geo, idx) => (
                  <mesh key={`back-${idx}`} geometry={geo} castShadow>
                    <meshToonMaterial color={hairColor} gradientMap={gradientMap} />
                  </mesh>
                ))}
              </group>
            </group>
          </group>

          {/* Left Arm: Shoulder -> Upper Arm -> Elbow -> Forearm -> Sculpted 5-Finger Hand */}
          <group ref={leftShoulderRef} position={[0.184, 0.425, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.049, 12, 12]} />
              <meshStandardMaterial map={jacketTex} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.145, 0]} castShadow>
              <cylinderGeometry args={[0.047, 0.041, 0.27, 12]} />
              <meshStandardMaterial map={jacketTex} roughness={0.32} />
            </mesh>
            <group ref={leftElbowRef} position={[0, -0.28, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.041, 10, 10]} />
                <meshStandardMaterial map={jacketTex} roughness={0.32} />
              </mesh>
              <mesh position={[0, -0.12, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.033, 0.23, 12]} />
                <meshStandardMaterial map={jacketTex} roughness={0.32} />
              </mesh>
              {/* Wrist & Sculpted Hand */}
              <group position={[0, -0.25, 0]}>
                <RoundedBox args={[0.036, 0.052, 0.052]} radius={0.01} position={[0, -0.02, 0.005]}>
                  <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                </RoundedBox>
                <mesh position={[0, -0.058, 0.012]}>
                  <boxGeometry args={[0.028, 0.042, 0.044]} />
                  <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                </mesh>
                <mesh position={[-0.01, -0.025, 0.034]} rotation={[0.45, 0, 0]}>
                  <capsuleGeometry args={[0.008, 0.024, 4, 6]} />
                  <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Right Arm + Smartphone in Sculpted 5-Finger Hand */}
          <group ref={rightShoulderRef} position={[-0.184, 0.425, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.049, 12, 12]} />
              <meshStandardMaterial map={jacketTex} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.145, 0]} castShadow>
              <cylinderGeometry args={[0.047, 0.041, 0.27, 12]} />
              <meshStandardMaterial map={jacketTex} roughness={0.32} />
            </mesh>
            <group ref={rightElbowRef} position={[0, -0.28, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.041, 10, 10]} />
                <meshStandardMaterial map={jacketTex} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.12, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.033, 0.23, 12]} />
                <meshStandardMaterial map={jacketTex} roughness={0.3} />
              </mesh>

              {/* Right Wrist, Sculpted Hand, and Realistic-Scale Smartphone */}
              <group ref={rightWristRef} position={[0, -0.25, 0]}>
                <RoundedBox args={[0.036, 0.052, 0.052]} radius={0.01} position={[0, -0.02, 0.005]}>
                  <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                </RoundedBox>
                {/* Fingers cradling behind smartphone sides without covering the display */}
                {[0.014, 0.004, -0.006, -0.016].map((zOff, i) => (
                  <mesh key={i} position={[0.008, -0.048, zOff]} rotation={[0, 0, 0.22]}>
                    <capsuleGeometry args={[0.006, 0.026, 4, 6]} />
                    <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                  </mesh>
                ))}
                <mesh position={[-0.012, -0.036, 0.026]} rotation={[0.35, 0, -0.25]}>
                  <capsuleGeometry args={[0.007, 0.022, 4, 6]} />
                  <meshToonMaterial color={skinColor} gradientMap={gradientMap} />
                </mesh>

                {/* Smartphone cradled upright in palm, screen unobstructed & facing camera */}
                <group
                  ref={phoneMountRef}
                  position={[0.036, -0.056, 0.058]}
                  rotation={[-1.08, Math.PI - 0.12, 0.04]}
                >
                  <Smartphone3D ref={phoneRef} rotation={[0, 0, Math.PI]} />
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
});

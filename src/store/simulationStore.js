import { create } from 'zustand';
import {
  SIM_STATES,
  FAILURE_MODES,
  SCENES,
  SIMULATED_SATELLITES,
  canTransition,
  buildSimulatedSnetraPacket,
} from '../simulation/stateMachine';

const INITIAL_CAPTION = {
  speaker: 'Narrator',
  text: 'Monsoon floodwaters submerge the district streets. Stranded on a raised road island, a survivor checks for escape.',
};

export const useSimulationStore = create((set, get) => ({
  // Playback & scene navigation
  currentScene: 1,
  sceneTime: 0,
  scene3Time: 0,
  scene4Time: 0,
  scene5Time: 0,
  scene6Time: 0,
  scene7Time: 0,
  scene8Time: 0,
  scene9Time: 0,
  isPlaying: true,
  guidedDemoMode: false,

  // Scene 1 smartphone reveal state
  scene1Phase: 'establishing', // 'establishing' | 'character' | 'phone_reveal' | 'phone_ready'
  phoneTakenOut: false,
  phoneClicked: false,

  // Core guarded state machine
  simState: SIM_STATES.EMERGENCY_DETECTED,
  failureMode: FAILURE_MODES.CELLULAR_UNAVAILABLE,
  messageQueue: [],
  deliveredMessageIds: [],

  // Shared single emergency packet (IT-10025)
  phoneStep: 'home', // 'home' | 'compose' | 'transmitting' | 'acknowledged'
  emergencyType: 'FLOOD',
  locationConfirmed: false,
  satelliteRelaySelected: false,
  locationLabel: '19.0760° N, 72.8777° E · Sector 4 Causeway (Simulated)',
  activePacket: null,
  sosSent: false,
  packetProgress: 0,

  // Phase 2 Hardware Hub
  selectedHardware: null,
  autoFollowHardware: true,

  // Phase 3 LEO Satellite
  selectedSatelliteId: 'LEO-SAT-04 (Sim)',
  satelliteLinkAvailable: true,
  satPacketProgress: 0,

  // Phase 4 Ground Gateway & Rescue Station
  gatewayProgress: 0,
  rescueAlertOpened: false,
  rescueAcknowledged: false,

  // Phase 5 Return ACK & Ending
  returnAckProgress: 0,
  returnHopIndex: 0,

  // Failure Lab ("WHAT IF COMMUNICATION FAILS?")
  failureLabOpen: false,
  failureLabState: {
    affectedComponent: 'Cellular Tower Network',
    whatFailed: 'Cellular backhaul offline in flood zone (baseline condition).',
    messageRetained: true,
    alternativeRoute: 'Local LoRa IN865 -> HUB_A (Arduino UNO Q) -> Satellite Modem',
    retryPossible: true,
    delivered: false,
  },

  // Accessibility, audio & UI
  isMuted: false,
  narrationEnabled: true,
  captionsEnabled: true,
  caption: INITIAL_CAPTION,
  architectureModalOpen: false,
  replayNonce: 0,

  // Controls
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  toggleGuidedDemo: () => set((s) => ({ guidedDemoMode: !s.guidedDemoMode })),
  setMuted: (isMuted) => set({ isMuted }),
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  toggleNarration: () => set((s) => ({ narrationEnabled: !s.narrationEnabled })),
  toggleCaptions: () => set((s) => ({ captionsEnabled: !s.captionsEnabled })),
  setArchitectureModalOpen: (open) => set({ architectureModalOpen: open }),
  setFailureLabOpen: (open) => set({ failureLabOpen: open }),
  setCaption: (speaker, text) => set({ caption: { speaker, text } }),

  selectHardware: (moduleId) => {
    const captions = {
      lora: ['SX1262 LoRa Module', 'Local IN865 transceiver receives IT-10025 from the smartphone and transfers it over SPI to Arduino UNO Q.'],
      unoq: ['Arduino UNO Q', 'Central hub validates IT-10025, fuses illustrative sensor readings, and prepares the satellite relay payload.'],
      sensors: ['Environmental Sensors', 'Water-level, soil-moisture, temperature, gas, and tilt probes provide illustrative threshold alerts.'],
      modem: ['Satellite Modem', 'Receives the processed message from UNO Q over UART and modulates it for the simulated LEO uplink.'],
      antenna: ['Satellite Antenna', 'Skyward L-band antenna connected to the Satellite Modem radiates the simulated uplink toward orbit.'],
    };
    const [speaker, text] =
      moduleId && captions[moduleId]
        ? captions[moduleId]
        : ['HUB_A Hardware', 'Select any module to inspect its role in the iTantra Edge architecture.'];
    set({ selectedHardware: moduleId, autoFollowHardware: !moduleId, caption: { speaker, text } });
  },

  resumeHardwareTour: () => set({ selectedHardware: null, autoFollowHardware: true }),

  selectSatellite: (satId) => {
    const sat = SIMULATED_SATELLITES.find((s) => s.id === satId);
    set({
      selectedSatelliteId: satId,
      caption: sat
        ? {
            speaker: sat.id,
            text: `Simulated orbital altitude ${sat.altitudeKm} km · Inclination ${sat.inclination}° · ${sat.visibility}.`,
          }
        : get().caption,
    });
  },

  // Scene 1: Flood -> Character -> Smartphone Reveal -> Screen Ready
  advanceScene1Time: (delta) => {
    const state = get();
    if (!state.isPlaying || state.currentScene !== 1) return;

    const nextTime = Math.min(state.sceneTime + delta, 45);
    let nextPhase = state.scene1Phase;
    let nextPhoneOut = state.phoneTakenOut;
    let nextCaption = state.caption;

    if (nextTime >= 7.5 && nextTime < 14.5 && state.scene1Phase === 'establishing') {
      nextPhase = 'character';
      nextCaption = {
        speaker: 'Narrator',
        text: 'Surrounded by surging floodwaters and submerged vehicles, the stranded survivor scans for help.',
      };
    } else if (nextTime >= 14.5 && !state.phoneTakenOut) {
      nextPhoneOut = true;
      nextPhase = 'phone_reveal';
      nextCaption = {
        speaker: 'Survivor',
        text: 'Reaching into their jacket pocket, the survivor draws their smartphone—it vibrates with zero cellular bars.',
      };
    } else if (nextTime >= 22.5 && state.scene1Phase !== 'phone_ready') {
      nextPhase = 'phone_ready';
      nextCaption = {
        speaker: 'Interaction',
        text: 'The iTantra offline hub HUB_A is detected nearby. Click the smartphone to enter the iTantra app.',
      };
    }

    set({
      sceneTime: nextTime,
      scene1Phase: nextPhase,
      phoneTakenOut: nextPhoneOut,
      caption: nextCaption,
    });
  },

  inspectSmartphone: () => {
    const state = get();
    if (state.currentScene !== 1) return;
    set({
      currentScene: 2,
      phoneTakenOut: true,
      phoneClicked: true,
      scene1Phase: 'phone_ready',
      phoneStep: state.sosSent ? 'transmitting' : 'splash',
      isPlaying: true,
      caption: {
        speaker: 'itantra',
        text: 'Opening the itantra offline application — cellular connectivity is unavailable.',
      },
    });
  },

  finishPhoneSplash: () =>
    set((s) =>
      s.phoneStep === 'splash'
        ? {
            phoneStep: 'home',
            caption: {
              speaker: 'itantra App',
              text: 'Cellular connectivity is unavailable. Open Emergency SOS to transmit through iTantra Edge hub HUB_A.',
            },
          }
        : {},
    ),

  // Scene 2 Phone Controls
  openSosComposer: () =>
    set({
      phoneStep: 'compose',
      caption: {
        speaker: 'itantra App',
        text: 'Select emergency type, confirm simulated coordinates, and choose Satellite Relay.',
      },
    }),

  setEmergencyType: (emergencyType) => set({ emergencyType }),
  toggleLocationConfirmed: () => set((s) => ({ locationConfirmed: !s.locationConfirmed })),
  toggleSatelliteRelay: () => set((s) => ({ satelliteRelaySelected: !s.satelliteRelaySelected })),

  sendSos: () => {
    const state = get();
    if (
      state.sosSent ||
      !state.locationConfirmed ||
      !state.satelliteRelaySelected ||
      !canTransition(state.simState, SIM_STATES.SOS_CREATED)
    ) {
      return false;
    }

    const messageId = 'IT-10025';
    if (state.deliveredMessageIds.includes(messageId)) return false;

    const packet = buildSimulatedSnetraPacket({
      messageId,
      emergencyType: state.emergencyType,
      locationLabel: state.locationLabel,
    });

    set({
      simState: SIM_STATES.SOS_CREATED,
      phoneStep: 'transmitting',
      sosSent: true,
      activePacket: packet,
      messageQueue: [packet],
      packetProgress: 0,
      caption: {
        speaker: 'S-NeTRA Codec',
        text: `Created ${messageId} (${packet.wireSizeBytes} B · ${packet.magic}). Preparing local LoRa hop to HUB_A...`,
      },
    });

    setTimeout(() => {
      const latest = get();
      if (canTransition(latest.simState, SIM_STATES.LORA_TRANSMITTING)) {
        set({
          simState: SIM_STATES.LORA_TRANSMITTING,
          activePacket: { ...latest.activePacket, deliveryStatus: 'LORA_TRANSMITTING' },
          caption: {
            speaker: 'LoRa Link (IN865)',
            text: 'Following IT-10025 across the flooded junction toward the Arduino UNO Q hub (HUB_A)...',
          },
        });
      }
    }, 650);

    return true;
  },

  advancePacketProgress: (delta) => {
    const state = get();
    if (state.simState !== SIM_STATES.LORA_TRANSMITTING || !state.isPlaying) return;
    const next = Math.min(state.packetProgress + delta * 0.24, 1);

    if (next >= 1 && canTransition(state.simState, SIM_STATES.UNOQ_PROCESSING)) {
      set({
        packetProgress: 1,
        currentScene: 3,
        scene3Time: 0,
        simState: SIM_STATES.UNOQ_PROCESSING,
        activePacket: state.activePacket
          ? { ...state.activePacket, deliveryStatus: 'UNOQ_PROCESSING' }
          : null,
        selectedHardware: null,
        autoFollowHardware: true,
        caption: {
          speaker: 'HUB_A Arrival',
          text: 'IT-10025 received by HUB_A! Opening weatherproof enclosure to inspect the Arduino UNO Q architecture.',
        },
      });
    } else {
      set({ packetProgress: next });
    }
  },

  // Scene 3 Hardware Hub progression
  advanceScene3Time: (delta) => {
    const state = get();
    if (state.currentScene !== 3 || !state.isPlaying) return;

    const prev = state.scene3Time;
    const next = Math.min(prev + delta, 30);
    let nextSimState = state.simState;
    let nextPacket = state.activePacket;
    let nextCaption = state.caption;

    if (state.autoFollowHardware) {
      if (prev < 3 && next >= 3) {
        nextCaption = {
          speaker: 'SX1262 LoRa Module',
          text: 'SX1262 receives IT-10025 on 865.2 MHz and transfers it over SPI to Arduino UNO Q (never direct to satellite).',
        };
      } else if (prev < 8 && next >= 8) {
        nextCaption = {
          speaker: 'Arduino UNO Q',
          text: 'Central hub validates IT-10025, fuses illustrative sensor telemetry, and prepares the satellite relay frame.',
        };
      } else if (prev < 14 && next >= 14) {
        nextCaption = {
          speaker: 'Environmental Sensors',
          text: 'Water 1.42 m [HIGH], Soil 96%, Temp 24.8 °C, Gas 18 ppm, Tilt 4.2° attached to distress telemetry.',
        };
      } else if (prev < 18.5 && next >= 18.5) {
        if (canTransition(nextSimState, SIM_STATES.SATELLITE_CONNECTING)) {
          nextSimState = SIM_STATES.SATELLITE_CONNECTING;
          if (nextPacket) nextPacket = { ...nextPacket, deliveryStatus: 'SATELLITE_CONNECTING' };
        }
        nextCaption = {
          speaker: 'Satellite Modem',
          text: 'UNO Q forwards IT-10025 via UART to the dedicated Satellite Modem for simulated LEO uplink.',
        };
      } else if (prev < 23.5 && next >= 23.5) {
        nextCaption = {
          speaker: 'Satellite Antenna',
          text: 'RF feed carries the simulated uplink skyward toward the LEO satellite constellation.',
        };
      }
    } else if (prev < 18.5 && next >= 18.5 && canTransition(nextSimState, SIM_STATES.SATELLITE_CONNECTING)) {
      nextSimState = SIM_STATES.SATELLITE_CONNECTING;
      if (nextPacket) nextPacket = { ...nextPacket, deliveryStatus: 'SATELLITE_CONNECTING' };
    }

    // Automatic seamless ascent into Scene 4 (LEO Orbit) once hardware sequence finishes at 28s
    if (prev < 28 && next >= 28 && state.autoFollowHardware) {
      set({
        scene3Time: next,
        simState: nextSimState,
        activePacket: nextPacket,
      });
      get().launchToSatelliteScene();
      return;
    }

    set({
      scene3Time: next,
      simState: nextSimState,
      activePacket: nextPacket,
      caption: nextCaption,
    });
  },

  launchToSatelliteScene: () => {
    const state = get();
    let nextState = state.simState;
    if (canTransition(nextState, SIM_STATES.SATELLITE_CONNECTING)) {
      nextState = SIM_STATES.SATELLITE_CONNECTING;
    }
    if (canTransition(nextState, SIM_STATES.SATELLITE_TRANSMITTING)) {
      nextState = SIM_STATES.SATELLITE_TRANSMITTING;
    }
    set({
      currentScene: 4,
      scene4Time: 0,
      satPacketProgress: 0,
      satelliteLinkAvailable: true,
      simState: nextState,
      activePacket: state.activePacket
        ? { ...state.activePacket, deliveryStatus: nextState }
        : null,
      caption: {
        speaker: 'Orbital Ascent',
        text: 'Ascending past storm clouds into simulated Low Earth Orbit—6 LEO satellites track across Earth’s horizon.',
      },
    });
  },

  // Scene 4: Simulated LEO Satellite Journey & Link Failure/Recovery
  advanceScene4Time: (delta) => {
    const state = get();
    if (state.currentScene !== 4 || !state.isPlaying) return;

    const next = state.scene4Time + delta;
    let nextProgress = state.satPacketProgress;
    let nextCaption = state.caption;

    if (next < 6) {
      nextCaption =
        state.scene4Time < 1
          ? state.caption
          : {
              speaker: 'Atmosphere Transition',
              text: 'Leaving Earth’s storm deck—blue atmospheric layers curve into simulated orbital space.',
            };
    } else if (state.satelliteLinkAvailable) {
      if (state.simState === SIM_STATES.SATELLITE_TRANSMITTING || state.simState === SIM_STATES.RETRYING_TRANSMISSION) {
        if (state.simState === SIM_STATES.RETRYING_TRANSMISSION) {
          set({ simState: SIM_STATES.SATELLITE_TRANSMITTING });
        }
        nextProgress = Math.min(state.satPacketProgress + delta * 0.065, 1);
        if (state.scene4Time < 6.5 && next >= 6.5) {
          nextCaption = {
            speaker: 'LEO-SAT-04 (Simulated)',
            text: 'IT-10025 locks onto simulated satellite LEO-SAT-04 (540 km altitude) and relays toward the ground gateway.',
          };
        }
      }
    }

    if (nextProgress >= 1 && state.satelliteLinkAvailable && canTransition(state.simState, SIM_STATES.GATEWAY_RECEIVED)) {
      set({
        scene4Time: next,
        satPacketProgress: 1,
        currentScene: 5,
        scene5Time: 0,
        gatewayProgress: 0,
        simState: SIM_STATES.GATEWAY_RECEIVED,
        activePacket: state.activePacket
          ? { ...state.activePacket, deliveryStatus: 'GATEWAY_RECEIVED' }
          : null,
        caption: {
          speaker: 'Ground Gateway (Sim)',
          text: 'Downlink received! The simulated ground gateway dish captures IT-10025 and forwards it to Rescue HQ.',
        },
      });
      return;
    }

    set({
      scene4Time: next,
      satPacketProgress: nextProgress,
      caption: nextCaption,
    });
  },

  simulateSatelliteFailure: () => {
    const state = get();
    if (state.currentScene !== 4 && !state.failureLabOpen) return;
    if (!canTransition(state.simState, SIM_STATES.SATELLITE_UNAVAILABLE) && state.simState !== SIM_STATES.SATELLITE_UNAVAILABLE) {
      return;
    }

    set({
      satelliteLinkAvailable: false,
      failureMode: FAILURE_MODES.SATELLITE_UNAVAILABLE,
      simState: SIM_STATES.MESSAGE_PENDING,
      activePacket: state.activePacket
        ? { ...state.activePacket, deliveryStatus: 'MESSAGE_PENDING' }
        : null,
      caption: {
        speaker: 'Link Unavailable (Simulated)',
        text: 'Satellite link lost! IT-10025 changes to PENDING and stays safely queued inside HUB_A until the link is restored.',
      },
    });
  },

  restoreSatelliteLink: () => {
    const state = get();
    if (state.satelliteLinkAvailable) return;
    const prevRetry = state.activePacket?.retryCount || 0;

    set({
      satelliteLinkAvailable: true,
      failureMode: FAILURE_MODES.NONE,
      simState: SIM_STATES.RETRYING_TRANSMISSION,
      satPacketProgress: Math.max(state.satPacketProgress, 0.15),
      activePacket: state.activePacket
        ? {
            ...state.activePacket,
            deliveryStatus: 'RETRYING_TRANSMISSION',
            retryCount: prevRetry + 1,
          }
        : null,
      caption: {
        speaker: 'Link Restored (Simulated)',
        text: `Satellite link restored! Retrying queued packet IT-10025 (Retry #${prevRetry + 1}) via LEO-SAT-04...`,
      },
    });

    setTimeout(() => {
      const latest = get();
      if (latest.simState === SIM_STATES.RETRYING_TRANSMISSION && canTransition(latest.simState, SIM_STATES.SATELLITE_TRANSMITTING)) {
        set({
          simState: SIM_STATES.SATELLITE_TRANSMITTING,
          activePacket: latest.activePacket
            ? { ...latest.activePacket, deliveryStatus: 'SATELLITE_TRANSMITTING' }
            : null,
        });
      }
    }, 800);
  },

  // Scene 5: Ground Gateway -> Rescue Command Centre
  advanceScene5Time: (delta) => {
    const state = get();
    if (state.currentScene !== 5 || !state.isPlaying) return;

    const next = state.scene5Time + delta;
    const nextGwProg = Math.min(state.gatewayProgress + delta * 0.1, 1);

    if (nextGwProg >= 1 && canTransition(state.simState, SIM_STATES.RESCUE_RECEIVED)) {
      set({
        scene5Time: next,
        gatewayProgress: 1,
        currentScene: 6,
        scene6Time: 0,
        rescueAlertOpened: true,
        simState: SIM_STATES.RESCUE_RECEIVED,
        activePacket: state.activePacket
          ? { ...state.activePacket, deliveryStatus: 'RESCUE_RECEIVED' }
          : null,
        caption: {
          speaker: 'Rescue Operations HQ',
          text: 'CRITICAL ALERT IT-10025 arrives at the Rescue Coordination Centre! Click ACKNOWLEDGE EMERGENCY to dispatch response.',
        },
      });
      return;
    }

    set({
      scene5Time: next,
      gatewayProgress: nextGwProg,
    });
  },

  // Scene 6: Rescue Command Centre & Acknowledge Action
  advanceScene6Time: (delta) => {
    const state = get();
    if (state.currentScene !== 6 || !state.isPlaying) return;
    set({ scene6Time: state.scene6Time + delta });
  },

  openRescueAlert: () => set({ rescueAlertOpened: true }),

  acknowledgeEmergency: () => {
    const state = get();
    if (
      state.simState !== SIM_STATES.RESCUE_RECEIVED ||
      state.rescueAcknowledged ||
      !canTransition(state.simState, SIM_STATES.ACKNOWLEDGEMENT_SENT)
    ) {
      return false;
    }

    set({
      rescueAcknowledged: true,
      simState: SIM_STATES.ACKNOWLEDGEMENT_SENT,
      activePacket: state.activePacket
        ? { ...state.activePacket, acknowledgementStatus: 'ACKNOWLEDGEMENT_SENT' }
        : null,
      caption: {
        speaker: 'Rescue Commander',
        text: 'Emergency IT-10025 acknowledged! Dispatching return confirmation back through the satellite link.',
      },
    });

    setTimeout(() => {
      const latest = get();
      if (canTransition(latest.simState, SIM_STATES.ACKNOWLEDGEMENT_RETURNING)) {
        set({
          currentScene: 7,
          scene7Time: 0,
          returnAckProgress: 0,
          returnHopIndex: 0,
          simState: SIM_STATES.ACKNOWLEDGEMENT_RETURNING,
          activePacket: latest.activePacket
            ? { ...latest.activePacket, acknowledgementStatus: 'ACKNOWLEDGEMENT_RETURNING' }
            : null,
          caption: {
            speaker: 'Return Link (Simulated)',
            text: 'Tracking ACK packet back from Rescue Centre → Ground Gateway → LEO Satellite → HUB_A → LoRa → Smartphone...',
          },
        });
      }
    }, 1100);

    return true;
  },

  // Scene 7: Return Acknowledgement Journey
  advanceScene7Time: (delta) => {
    const state = get();
    if (state.currentScene !== 7 || !state.isPlaying) return;

    const next = state.scene7Time + delta;
    const prog = Math.min(state.returnAckProgress + delta * 0.085, 1);
    const hop = Math.min(Math.floor(prog * 6), 5);

    if (prog >= 1 && canTransition(state.simState, SIM_STATES.PHONE_ACKNOWLEDGED)) {
      set({
        scene7Time: next,
        returnAckProgress: 1,
        returnHopIndex: 5,
        currentScene: 8,
        scene8Time: 0,
        phoneStep: 'acknowledged',
        simState: SIM_STATES.PHONE_ACKNOWLEDGED,
        deliveredMessageIds: ['IT-10025'],
        activePacket: state.activePacket
          ? {
              ...state.activePacket,
              deliveryStatus: 'DELIVERED',
              acknowledgementStatus: 'PHONE_ACKNOWLEDGED',
            }
          : null,
        caption: {
          speaker: 'itantra Notification',
          text: 'Your emergency alert has reached the rescue coordination centre. Help is being coordinated.',
        },
      });
      return;
    }

    set({
      scene7Time: next,
      returnAckProgress: prog,
      returnHopIndex: hop,
    });
  },

  // Scene 8: Survivor Receives Confirmation & Relief
  advanceScene8Time: (delta) => {
    const state = get();
    if (state.currentScene !== 8 || !state.isPlaying) return;

    const next = state.scene8Time + delta;
    if (next >= 11 && canTransition(state.simState, SIM_STATES.RESCUE_RESPONSE_STARTED)) {
      set({
        scene8Time: next,
        currentScene: 9,
        scene9Time: 0,
        simState: SIM_STATES.RESCUE_RESPONSE_STARTED,
        caption: {
          speaker: 'Simulated Rescue Response',
          text: 'A simulated rescue boat approaches the flooded causeway—help is on the way.',
        },
      });
      return;
    }

    set({ scene8Time: next });
  },

  // Scene 9: Rescue Boat & Final Brand Outro
  advanceScene9Time: (delta) => {
    const state = get();
    if (state.currentScene !== 9 || !state.isPlaying) return;
    const next = Math.min(state.scene9Time + delta, 24);
    let nextCaption = state.caption;
    if (state.scene9Time < 11 && next >= 11) {
      nextCaption = {
        speaker: 'iTantra Edge',
        text: 'Communication when conventional networks fail.',
      };
    }
    set({ scene9Time: next, caption: nextCaption });
  },

  // Interactive "WHAT IF COMMUNICATION FAILS?" Simulator
  triggerFailureScenario: (stepKey) => {
    const state = get();
    const basePacket =
      state.activePacket ||
      buildSimulatedSnetraPacket({
        messageId: 'IT-10025',
        emergencyType: state.emergencyType,
        locationLabel: state.locationLabel,
      });

    const scenarios = {
      cellular_fail: {
        simState: SIM_STATES.EMERGENCY_DETECTED,
        failureMode: FAILURE_MODES.CELLULAR_UNAVAILABLE,
        info: {
          affectedComponent: 'Conventional Cellular Tower',
          whatFailed: 'Cellular backhaul and towers offline across disaster sector.',
          messageRetained: true,
          alternativeRoute: 'iTantra switches to local LoRa IN865 -> HUB_A (Arduino UNO Q) -> Satellite Modem.',
          retryPossible: true,
          delivered: false,
        },
      },
      lora_fail: {
        simState: SIM_STATES.LORA_FAILED,
        failureMode: FAILURE_MODES.LORA_FAILED,
        info: {
          affectedComponent: 'Local LoRa Link (SX1262)',
          whatFailed: 'RF interference blocks smartphone-to-HUB_A LoRa packet delivery.',
          messageRetained: true,
          alternativeRoute: 'None automatic (phone does not connect directly to satellite). Held in phone outbox.',
          retryPossible: true,
          delivered: false,
        },
      },
      hub_fail: {
        simState: SIM_STATES.HUB_UNAVAILABLE,
        failureMode: FAILURE_MODES.HUB_UNAVAILABLE,
        info: {
          affectedComponent: 'Arduino UNO Q Edge Hub (HUB_A)',
          whatFailed: 'UNO Q hub temporarily offline; local LoRa ACK withheld.',
          messageRetained: true,
          alternativeRoute: 'None implemented for direct satellite bypass; packet queued for hub recovery.',
          retryPossible: true,
          delivered: false,
        },
      },
      sat_fail: {
        simState: SIM_STATES.SATELLITE_UNAVAILABLE,
        failureMode: FAILURE_MODES.SATELLITE_UNAVAILABLE,
        info: {
          affectedComponent: 'Satellite Modem / LEO Link (Simulated)',
          whatFailed: 'No simulated LEO satellite pass in cone; uplink unavailable.',
          messageRetained: true,
          alternativeRoute: 'UNO Q transitions IT-10025 to MESSAGE_PENDING in HUB_A flash queue.',
          retryPossible: true,
          delivered: false,
        },
      },
      queue_msg: {
        simState: SIM_STATES.MESSAGE_PENDING,
        failureMode: FAILURE_MODES.SATELLITE_UNAVAILABLE,
        info: {
          affectedComponent: 'HUB_A Store-and-Forward Queue',
          whatFailed: 'Transmission paused while waiting for simulated satellite window.',
          messageRetained: true,
          alternativeRoute: 'IT-10025 remains queued with CRC-16 intact and retry counter armed.',
          retryPossible: true,
          delivered: false,
        },
      },
      restore_sat: {
        simState: SIM_STATES.RETRYING_TRANSMISSION,
        failureMode: FAILURE_MODES.NONE,
        info: {
          affectedComponent: 'Satellite Modem -> LEO-SAT-04 (Simulated)',
          whatFailed: 'Resolved: simulated satellite visibility window restored.',
          messageRetained: true,
          alternativeRoute: 'UNO Q flushes queued IT-10025 via UART to Satellite Modem.',
          retryPossible: true,
          delivered: false,
        },
      },
      gateway_ok: {
        simState: SIM_STATES.GATEWAY_RECEIVED,
        failureMode: FAILURE_MODES.NONE,
        info: {
          affectedComponent: 'Simulated Ground Gateway',
          whatFailed: 'Resolved: IT-10025 demodulated and verified at gateway.',
          messageRetained: true,
          alternativeRoute: 'Forwarded to Rescue Coordination Centre.',
          retryPossible: false,
          delivered: true,
        },
      },
      rescue_ack: {
        simState: SIM_STATES.ACKNOWLEDGEMENT_SENT,
        failureMode: FAILURE_MODES.NONE,
        info: {
          affectedComponent: 'Rescue Coordination Centre',
          whatFailed: 'Resolved: Rescue operator acknowledged IT-10025.',
          messageRetained: true,
          alternativeRoute: 'Return ACK dispatched over Satellite -> UNO Q -> LoRa.',
          retryPossible: false,
          delivered: true,
        },
      },
      ack_return: {
        simState: SIM_STATES.PHONE_ACKNOWLEDGED,
        failureMode: FAILURE_MODES.NONE,
        info: {
          affectedComponent: 'Survivor Smartphone (SURVIVOR_DEVICE)',
          whatFailed: 'Resolved: End-to-end delivery and acknowledgement complete.',
          messageRetained: true,
          alternativeRoute: 'Full round-trip verified for IT-10025.',
          retryPossible: false,
          delivered: true,
        },
      },
    };

    const chosen = scenarios[stepKey];
    if (!chosen) return;
    const retryBump = stepKey === 'restore_sat' ? (basePacket.retryCount || 0) + 1 : basePacket.retryCount || 0;

    set({
      simState: chosen.simState,
      failureMode: chosen.failureMode,
      satelliteLinkAvailable: chosen.failureMode !== FAILURE_MODES.SATELLITE_UNAVAILABLE,
      activePacket: { ...basePacket, deliveryStatus: chosen.simState, retryCount: retryBump },
      failureLabState: chosen.info,
    });
  },

  resetFailureLab: () =>
    set({
      failureMode: FAILURE_MODES.CELLULAR_UNAVAILABLE,
      satelliteLinkAvailable: true,
      simState: SIM_STATES.EMERGENCY_DETECTED,
      failureLabState: {
        affectedComponent: 'Cellular Tower Network',
        whatFailed: 'Cellular backhaul offline in flood zone (baseline condition).',
        messageRetained: true,
        alternativeRoute: 'Local LoRa IN865 -> HUB_A (Arduino UNO Q) -> Satellite Modem',
        retryPossible: true,
        delivered: false,
      },
    }),

  // Scene Navigation (preserves single IT-10025 packet)
  jumpToScene: (sceneId) => {
    const target = SCENES.find((s) => s.id === sceneId);
    if (!target || !target.implemented) return;

    const state = get();
    const ensurePacket = (statusOverride) => {
      const base =
        state.activePacket ||
        buildSimulatedSnetraPacket({
          messageId: 'IT-10025',
          emergencyType: state.emergencyType,
          locationLabel: state.locationLabel,
        });
      return statusOverride ? { ...base, deliveryStatus: statusOverride } : base;
    };

    if (sceneId === 1) {
      set((s) => ({
        currentScene: 1,
        sceneTime: 0,
        scene1Phase: 'establishing',
        phoneTakenOut: false,
        phoneClicked: false,
        isPlaying: true,
        replayNonce: s.replayNonce + 1,
        caption: INITIAL_CAPTION,
      }));
    } else if (sceneId === 2) {
      set({
        currentScene: 2,
        phoneTakenOut: true,
        phoneClicked: true,
        scene1Phase: 'phone_ready',
        phoneStep: state.sosSent ? 'transmitting' : 'splash',
        isPlaying: true,
        caption: {
          speaker: 'itantra',
          text: 'Opening the itantra offline application — cellular connectivity is unavailable.',
        },
      });
    } else if (sceneId === 3) {
      set({
        currentScene: 3,
        scene3Time: 0,
        phoneTakenOut: true,
        sosSent: true,
        activePacket: ensurePacket('UNOQ_PROCESSING'),
        simState: SIM_STATES.UNOQ_PROCESSING,
        selectedHardware: null,
        autoFollowHardware: true,
        isPlaying: true,
        caption: {
          speaker: 'HUB_A Enclosure',
          text: 'Packet IT-10025 arrives over local LoRa at HUB_A. Inspecting Arduino UNO Q hardware...',
        },
      });
    } else if (sceneId === 4) {
      set({
        currentScene: 4,
        scene4Time: 0,
        satPacketProgress: 0,
        satelliteLinkAvailable: true,
        sosSent: true,
        activePacket: ensurePacket('SATELLITE_TRANSMITTING'),
        simState: SIM_STATES.SATELLITE_TRANSMITTING,
        isPlaying: true,
        caption: {
          speaker: 'LEO Orbit (Simulated)',
          text: 'Entering simulated Low Earth Orbit—IT-10025 relays via LEO-SAT-04 toward Earth.',
        },
      });
    } else if (sceneId === 5) {
      set({
        currentScene: 5,
        scene5Time: 0,
        gatewayProgress: 0,
        sosSent: true,
        activePacket: ensurePacket('GATEWAY_RECEIVED'),
        simState: SIM_STATES.GATEWAY_RECEIVED,
        isPlaying: true,
        caption: {
          speaker: 'Ground Gateway (Sim)',
          text: 'Simulated ground station dish receives IT-10025 and relays it to the Rescue Coordination Centre.',
        },
      });
    } else if (sceneId === 6) {
      set({
        currentScene: 6,
        scene6Time: 0,
        rescueAlertOpened: true,
        rescueAcknowledged: false,
        sosSent: true,
        activePacket: ensurePacket('RESCUE_RECEIVED'),
        simState: SIM_STATES.RESCUE_RECEIVED,
        isPlaying: true,
        caption: {
          speaker: 'Rescue Operations HQ',
          text: 'IT-10025 alert active! Click ACKNOWLEDGE EMERGENCY to notify the survivor.',
        },
      });
    } else if (sceneId === 7) {
      set({
        currentScene: 7,
        scene7Time: 0,
        returnAckProgress: 0,
        returnHopIndex: 0,
        rescueAcknowledged: true,
        sosSent: true,
        activePacket: ensurePacket('ACKNOWLEDGEMENT_RETURNING'),
        simState: SIM_STATES.ACKNOWLEDGEMENT_RETURNING,
        isPlaying: true,
        caption: {
          speaker: 'Return Link (Simulated)',
          text: 'Tracking acknowledgement back through Gateway → LEO Satellite → HUB_A → LoRa → Smartphone.',
        },
      });
    } else if (sceneId === 8) {
      set({
        currentScene: 8,
        scene8Time: 0,
        phoneTakenOut: true,
        phoneStep: 'acknowledged',
        rescueAcknowledged: true,
        sosSent: true,
        activePacket: ensurePacket('PHONE_ACKNOWLEDGED'),
        simState: SIM_STATES.PHONE_ACKNOWLEDGED,
        isPlaying: true,
        caption: {
          speaker: 'itantra Notification',
          text: 'Your emergency alert has reached the rescue coordination centre. Help is being coordinated.',
        },
      });
    } else if (sceneId === 9) {
      set({
        currentScene: 9,
        scene9Time: 0,
        phoneTakenOut: true,
        rescueAcknowledged: true,
        sosSent: true,
        activePacket: ensurePacket('RESCUE_RESPONSE_STARTED'),
        simState: SIM_STATES.RESCUE_RESPONSE_STARTED,
        isPlaying: true,
        caption: {
          speaker: 'Simulated Rescue Response',
          text: 'Simulated rescue boat approaches the flooded causeway as coordination completes.',
        },
      });
    }
  },

  replayCurrentScene: () => {
    const { currentScene, jumpToScene } = get();
    jumpToScene(currentScene);
  },

  restartScenario: () => {
    set((s) => ({
      currentScene: 1,
      sceneTime: 0,
      scene3Time: 0,
      scene4Time: 0,
      scene5Time: 0,
      scene6Time: 0,
      scene7Time: 0,
      scene8Time: 0,
      scene9Time: 0,
      isPlaying: true,
      scene1Phase: 'establishing',
      phoneTakenOut: false,
      phoneClicked: false,
      simState: SIM_STATES.EMERGENCY_DETECTED,
      failureMode: FAILURE_MODES.CELLULAR_UNAVAILABLE,
      messageQueue: [],
      deliveredMessageIds: [],
      phoneStep: 'splash',
      emergencyType: 'FLOOD',
      locationConfirmed: false,
      satelliteRelaySelected: false,
      activePacket: null,
      sosSent: false,
      packetProgress: 0,
      selectedHardware: null,
      autoFollowHardware: true,
      selectedSatelliteId: 'LEO-SAT-04 (Sim)',
      satelliteLinkAvailable: true,
      satPacketProgress: 0,
      gatewayProgress: 0,
      rescueAlertOpened: false,
      rescueAcknowledged: false,
      returnAckProgress: 0,
      returnHopIndex: 0,
      failureLabOpen: false,
      replayNonce: s.replayNonce + 1,
      caption: INITIAL_CAPTION,
    }));
  },
}));

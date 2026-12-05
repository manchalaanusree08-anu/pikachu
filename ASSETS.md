# iTantra Edge Simulator — Complete 3D Asset & Brand Documentation

## Official Brand Identity
- `src/components/ITantraLogo.jsx`: Faithful high-resolution vector recreation of the circular dark-green background, white vertical waveform symbol, and lowercase `itantra` wordmark specified in the project brief (no external logo PNG was attached in the prompt or present in `C:\ITANTRAA\itantra`).

## Complete Procedural 3D Assets (100% Offline, No External CDN)
- **Phase 1 & 5 Character & Smartphone**:
  - `src/assets/animeCharacterBuilder.js` + `src/components/StylizedCharacter.jsx`: Human-proportioned (~1.74 m) sculpted 3D anime character with vertex-sculpted jawline/nose/eye sockets, 4-band cel-shaded toon skin, procedural layered anime iris textures, blink shutters, animated worried & relieved eyebrow/mouth expressions, 16 tapered `CatmullRomCurve3` windswept hair locks, waterproof rescue parka, field backpack, articulated arms/hands/fingers, pocket-reach smartphone draw, and two-handed phone interaction.
  - `src/components/Smartphone3D.jsx`: Ruggedized `78 mm × 162 mm` smartphone with live lock/alert screen (`NO CELLULAR SERVICE`) and return ACK screen (`Help is being coordinated`).
- **Phase 1 & 5 Flood Environment & Rescue Boat**:
  - `src/scenes/FloodEnvironment.jsx`: Elevated concrete causeway island, damaged guardrail, 5 partially submerged urban buildings, 2 submerged vehicles, directional rushing GLSL floodwater with island wakes, 1,800 rain streaks, lightning/thunder, and `HUB_A` platform.
  - `src/components/RescueBoatResponse.jsx`: Inflatable motorized rescue boat with flashing beacon, spotlight, and 2 helmeted rescue responders.
- **Phase 2 Hardware Hub (`HUB_A`)**:
  - `src/components/hardware/ArduinoUnoQModel.jsx`: Approximate 3D UNO-form-factor PCB representing Arduino UNO Q (not an official CAD STEP export), dual SoC/MCU packages, pin headers, USB-C, power jack, Qwiic JST, and animated LEDs.
  - `src/components/hardware/LoraModuleModel.jsx`, `EnvironmentalSensorsModel.jsx`, `SatelliteModemModel.jsx`, `SatelliteAntennaModel.jsx`, `HardwareHubScene.jsx`: Separate wired modules (`SX1262 -> SPI -> UNO Q -> UART -> Satellite Modem -> Coax -> Satellite Antenna`).
- **Phase 3 LEO Satellite Space World**:
  - `src/scenes/SatelliteScene.jsx`: Procedural 1024×512 Earth continents/oceans/night-city-lights texture, rotating cloud layer, GLSL blue atmospheric rim shader, orbital starfield, and 6 animated 3D LEO satellites (`LEO-SAT-01..06 (Simulated)`).
- **Phase 4 Ground Gateway & Rescue Command Centre**:
  - `src/scenes/GroundGatewayScene.jsx`: Steerable parabolic tracking dish (`LatheGeometry`), equipment shelter, and backhaul tower.
  - `src/scenes/RescueStationScene.jsx`: Operations room with 3 animated rescue operators, dual-monitor consoles, and dynamic CanvasTexture digital flood-map command display.

## Recommended Blender GLB/GLTF Upgrades (`public/models/`)
- `character_survivor.glb` (rigged humanoid with facial morph targets and cloth normal maps)
- `uno_q_hub_assembly.glb` (exact CAD-matched Arduino UNO Q & enclosure assembly)
- `leo_satellite.glb`, `ground_gateway_dish.glb`, `rescue_command_room.glb`

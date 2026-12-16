# MANTISM — Interactive Luxury Architectural Experience

An immersive, responsive web experience showcasing the **MANTISM** manta-ray coastal villa across desktop (`16:9`) and mobile (`9:16`) viewports.

## Features
- **Exterior Landing View**: Full architectural exterior presentation with level selection (**Top Floor** active, **Bottom Floor** coming soon).
- **Top Floor Cutaway**: 90-degree top-down floor plate with floating cyan holographic room markers (Master Bedroom, Master Bathroom, Games Room, and interactive **Spa & Sauna**).
- **Spa & Sauna 360° Panorama Viewer**: Custom Three.js WebGL equirectangular panorama (`2048 × 1024`) with mouse/touch drag-to-look, scroll/pinch/button zoom, camera reset, and pitch clamping.
- **Continuous Time-of-Day Lighting Slider**: Scrub smoothly from **12:00 Noon** → **18:00 Sunset** → **23:30 Night** across all three views, turning exterior surroundings pitch black at night while illuminating the villa's interiors, backlit cedar sauna, and infinity pool.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

## Standalone Single-File HTML Build
```bash
npm run build:html
```
Generates a self-contained `mantism-standalone/index.html` with all assets inlined verbatim.

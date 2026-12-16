import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { computeTimeLighting } from '../utils/timeLighting';
import { NavButton } from './NavButton';
import { TimeSlider } from './TimeSlider';

interface PanoramaViewProps {
  title: string;
  imageSrc: string;
  timeValue: number;
  onTimeChange: (value: number) => void;
  onBackToTopFloor: () => void;
}

const DEFAULT_LON = 180; // Center of equirectangular image (ocean vista + twin spa beds + glass sauna)
const DEFAULT_LAT = -2;
const MIN_LAT = -82;
const MAX_LAT = 82;

function getFovBounds(width: number, height: number) {
  // On 9:16 portrait phones, widen vertical FOV so horizontal FOV stays expansive and natural
  const isPortrait = height > width;
  return isPortrait
    ? { defaultFov: 90, minFov: 52, maxFov: 108 }
    : { defaultFov: 72, minFov: 38, maxFov: 92 };
}

const PANORAMA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Physically inspired equirectangular lighting shader:
 * - At uNoon = 0, uNight = 0 (18:00 Sunset): renders the original 2048x1024 panorama verbatim.
 * - At uNoon -> 1 (12:00 Noon): brightens crisp coastal daylight cleanly.
 * - At uNight -> 1 (23:30 Night): turns the sky, clouds, horizon, and ocean outside the
 *   curved floor-to-ceiling windows pitch black, dims ambient indoor surfaces into rich
 *   evening spa lighting, and lets the warm golden sauna, cove LEDs, and candles shine.
 */
const PANORAMA_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uNoon;
  uniform float uNight;
  varying vec2 vUv;

  void main() {
    // Flip U back to match SphereGeometry.scale(-1, 1, 1) standard equirectangular UV orientation
    vec4 texel = texture2D(uTexture, vUv);
    vec3 col = texel.rgb;

    // 1. Midday Noon Daylight Lift
    if (uNoon > 0.001) {
      vec3 noonCol = col * vec3(1.10, 1.12, 1.15) + vec3(0.025, 0.03, 0.035);
      col = mix(col, clamp(noonCol, 0.0, 1.0), uNoon);
    }

    // 2. Deep Pitch-Black Outside Night + Warm Illuminated Sauna & Spa Interior
    if (uNight > 0.001) {
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;

      // Exact curved panoramic window opening in equirectangular UV space (u: 0.43..0.81, v: bottom->top)
      float winU = smoothstep(0.418, 0.442, vUv.x) * (1.0 - smoothstep(0.796, 0.818, vUv.x));
      float vTop = mix(0.615, 0.705, clamp((vUv.x - 0.43) / 0.38, 0.0, 1.0));
      float vBot = mix(0.415, 0.305, smoothstep(0.48, 0.78, vUv.x));
      float winV = smoothstep(vBot - 0.025, vBot + 0.02, vUv.y) * (1.0 - smoothstep(vTop - 0.02, vTop + 0.025, vUv.y));
      float inWindow = winU * winV;

      // Detect cool/daylight sky, clouds, turquoise ocean, and sunlit exterior vegetation outside the glass
      float coolBias = col.b - col.r; // Strongly positive for blue sky & turquoise ocean
      float cyanBias = col.g - col.r; // Positive for turquoise water & green sunlit palms

      float isSkyOrOcean = smoothstep(-0.04, 0.06, coolBias) * smoothstep(0.14, 0.38, col.b);
      float isBrightCloud = smoothstep(0.56, 0.76, col.b) * smoothstep(-0.07, 0.03, coolBias);
      float isSunlitExteriorFoliage =
        smoothstep(0.01, 0.09, cyanBias) *
        smoothstep(0.18, 0.55, col.g) *
        smoothstep(0.42, 0.48, vUv.y);
      // Bright neutral-white exterior concrete arch & bright beach horizon in upper window
      float isBrightExterior =
        smoothstep(0.62, 0.80, luma) *
        (1.0 - smoothstep(0.06, 0.16, col.r - col.b)) *
        smoothstep(0.44, 0.52, vUv.y);

      // Protect warm indoor furniture (massage beds, pillows, cream armchair, golden orchids) in foreground
      float isWarmIndoorForeground =
        smoothstep(0.07, 0.17, col.r - col.b) *
        (1.0 - smoothstep(0.44, 0.56, vUv.y));

      float outsideMask = inWindow * clamp(
        max(max(isSkyOrOcean, isBrightCloud), max(isSunlitExteriorFoliage, isBrightExterior)) *
        (1.0 - isWarmIndoorForeground * 0.85),
        0.0,
        1.0
      );

      // Pitch-black exterior night sky & ocean (barely-perceptible dark obsidian reflection)
      vec3 pitchBlackOutside = col * vec3(0.012, 0.016, 0.028);

      // Dim interior ambient lighting into a rich, intimate luxury night sanctuary
      vec3 darkInterior = col * vec3(0.28, 0.24, 0.21);

      // Extract & boost real warm architectural light sources (sauna wood glow, LED cove strips, candles, floor reflections)
      float warmth = smoothstep(0.06, 0.24, col.r - col.b);
      float lightEmission = smoothstep(0.36, 0.86, col.r) * warmth * (1.0 - outsideMask);
      // Extra warm radiance inside the cedar sauna cabin (u ~ 0.25..0.43)
      float inSauna = smoothstep(0.24, 0.27, vUv.x) * (1.0 - smoothstep(0.415, 0.44, vUv.x)) *
                      smoothstep(0.26, 0.34, vUv.y) * (1.0 - smoothstep(0.62, 0.68, vUv.y));
      float saunaBoost = inSauna * smoothstep(0.22, 0.72, luma) * warmth;

      vec3 warmLight = col * vec3(1.18, 0.84, 0.46) * (lightEmission * 0.72 + saunaBoost * 0.55);

      // Subtle cool dark tone on glass mullions & cool indoor shadows
      vec3 nightInterior = darkInterior + warmLight * (0.85 + 0.25 * sat);
      vec3 nightCol = mix(nightInterior, pitchBlackOutside, outsideMask);

      col = mix(col, clamp(nightCol, 0.0, 1.0), uNight);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function PanoramaView({
  title,
  imageSrc,
  timeValue,
  onTimeChange,
  onBackToTopFloor,
}: PanoramaViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Live shader uniforms updated directly from timeValue without recreating WebGL context
  const uniformsRef = useRef<{
    uNoon: { value: number };
    uNight: { value: number };
  }>({
    uNoon: { value: computeTimeLighting(timeValue).noonAmt },
    uNight: { value: computeTimeLighting(timeValue).nightAmt },
  });

  useEffect(() => {
    const { noonAmt, nightAmt } = computeTimeLighting(timeValue);
    uniformsRef.current.uNoon.value = noonAmt;
    uniformsRef.current.uNight.value = nightAmt;
  }, [timeValue]);

  // Shared mutable camera target state accessed by the Three.js animation loop and UI controls
  const boundsRef = useRef(
    getFovBounds(
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.innerHeight : 720,
    ),
  );

  const viewStateRef = useRef({
    lon: DEFAULT_LON,
    lat: DEFAULT_LAT,
    targetLon: DEFAULT_LON,
    targetLat: DEFAULT_LAT,
    fov: boundsRef.current.defaultFov,
    targetFov: boundsRef.current.defaultFov,
  });

  const adjustZoom = useCallback((deltaFov: number) => {
    setHasInteracted(true);
    const state = viewStateRef.current;
    const { minFov, maxFov } = boundsRef.current;
    state.targetFov = THREE.MathUtils.clamp(
      state.targetFov + deltaFov,
      minFov,
      maxFov,
    );
  }, []);

  const resetView = useCallback(() => {
    setHasInteracted(true);
    const state = viewStateRef.current;
    state.targetLon = DEFAULT_LON;
    state.targetLat = DEFAULT_LAT;
    state.targetFov = boundsRef.current.defaultFov;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    boundsRef.current = getFovBounds(width, height);
    const initialFov = boundsRef.current.defaultFov;

    // Reset view state on mount
    viewStateRef.current = {
      lon: DEFAULT_LON,
      lat: DEFAULT_LAT,
      targetLon: DEFAULT_LON,
      targetLat: DEFAULT_LAT,
      fov: initialFov,
      targetFov: initialFov,
    };
    setIsLoaded(false);

    const scene = new THREE.Scene();

    // Camera positioned at exact center of the sphere (0, 0, 0)
    const camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.1, 1100);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    renderer.domElement.className = 'panorama-canvas';
    renderer.domElement.setAttribute('aria-label', `${title} 360-degree interactive panorama`);
    container.appendChild(renderer.domElement);

    // Finer spherical tessellation for clean UV interpolation across full 360° view
    const geometry = new THREE.SphereGeometry(500, 96, 64);
    geometry.scale(-1, 1, 1);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load(
      imageSrc,
      (loadedTexture) => {
        loadedTexture.needsUpdate = true;
        setIsLoaded(true);
      },
      undefined,
      () => {
        setIsLoaded(true);
      },
    );
    // Shader operates directly in display sRGB space so Sunset (uNoon=0, uNight=0) is 100% verbatim
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = maxAnisotropy;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uNoon: uniformsRef.current.uNoon,
        uNight: uniformsRef.current.uNight,
      },
      vertexShader: PANORAMA_VERTEX_SHADER,
      fragmentShader: PANORAMA_FRAGMENT_SHADER,
      depthWrite: false,
    });

    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);

    const lookTarget = new THREE.Vector3();

    // Pointer & multi-touch state (supports mouse drag, touch drag, and 2-finger pinch zoom)
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastSingleX = 0;
    let lastSingleY = 0;
    let lastPinchDist: number | null = null;

    const getPinchDistance = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      return Math.hypot(dx, dy);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        lastSingleX = e.clientX;
        lastSingleY = e.clientY;
        lastPinchDist = null;
        setIsDragging(true);
      } else if (activePointers.size === 2) {
        lastPinchDist = getPinchDistance();
      }
      setHasInteracted(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const state = viewStateRef.current;

      if (activePointers.size === 1) {
        const dx = e.clientX - lastSingleX;
        const dy = e.clientY - lastSingleY;
        lastSingleX = e.clientX;
        lastSingleY = e.clientY;

        // Scale drag sensitivity gently with current FOV; boost slightly on touch/portrait screens
        const isTouchOrNarrow = e.pointerType === 'touch' || window.innerWidth < 720;
        const baseSens = isTouchOrNarrow ? 0.22 : 0.14;
        const sensitivity = baseSens * (state.fov / boundsRef.current.defaultFov);
        state.targetLon -= dx * sensitivity;
        state.targetLat = THREE.MathUtils.clamp(
          state.targetLat + dy * sensitivity,
          MIN_LAT,
          MAX_LAT,
        );
      } else if (activePointers.size === 2) {
        const dist = getPinchDistance();
        if (dist !== null && lastPinchDist !== null) {
          const delta = lastPinchDist - dist;
          const { minFov, maxFov } = boundsRef.current;
          state.targetFov = THREE.MathUtils.clamp(
            state.targetFov + delta * 0.14,
            minFov,
            maxFov,
          );
        }
        lastPinchDist = dist;
      }
    };

    const onPointerUpOrCancel = (e: PointerEvent) => {
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      activePointers.delete(e.pointerId);

      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastSingleX = remaining.x;
        lastSingleY = remaining.y;
        lastPinchDist = null;
      } else if (activePointers.size === 0) {
        lastPinchDist = null;
        setIsDragging(false);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setHasInteracted(true);
      const state = viewStateRef.current;
      const { minFov, maxFov } = boundsRef.current;
      const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.05, 6);
      state.targetFov = THREE.MathUtils.clamp(
        state.targetFov + delta,
        minFov,
        maxFov,
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const state = viewStateRef.current;
      const { minFov, maxFov } = boundsRef.current;
      if (e.key === 'Escape') {
        onBackToTopFloor();
      } else if (e.key === 'ArrowLeft') {
        setHasInteracted(true);
        state.targetLon -= 8;
      } else if (e.key === 'ArrowRight') {
        setHasInteracted(true);
        state.targetLon += 8;
      } else if (e.key === 'ArrowUp') {
        setHasInteracted(true);
        state.targetLat = THREE.MathUtils.clamp(state.targetLat + 6, MIN_LAT, MAX_LAT);
      } else if (e.key === 'ArrowDown') {
        setHasInteracted(true);
        state.targetLat = THREE.MathUtils.clamp(state.targetLat - 6, MIN_LAT, MAX_LAT);
      } else if (e.key === '+' || e.key === '=') {
        setHasInteracted(true);
        state.targetFov = THREE.MathUtils.clamp(state.targetFov - 6, minFov, maxFov);
      } else if (e.key === '-' || e.key === '_') {
        setHasInteracted(true);
        state.targetFov = THREE.MathUtils.clamp(state.targetFov + 6, minFov, maxFov);
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const prevWasPortrait = boundsRef.current.defaultFov > 80;
      const nextBounds = getFovBounds(w, h);
      const nextIsPortrait = nextBounds.defaultFov > 80;
      boundsRef.current = nextBounds;

      if (prevWasPortrait !== nextIsPortrait) {
        viewStateRef.current.targetFov = nextBounds.defaultFov;
      } else {
        viewStateRef.current.targetFov = THREE.MathUtils.clamp(
          viewStateRef.current.targetFov,
          nextBounds.minFov,
          nextBounds.maxFov,
        );
      }

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUpOrCancel);
    canvas.addEventListener('pointercancel', onPointerUpOrCancel);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const state = viewStateRef.current;

      // Smooth damping for fluid architectural camera motion
      const damping = 0.14;
      state.lon += (state.targetLon - state.lon) * damping;
      state.lat += (state.targetLat - state.lat) * damping;
      state.fov += (state.targetFov - state.fov) * damping;

      // Strict pitch clamping guarantees the camera can never invert
      const clampedLat = THREE.MathUtils.clamp(state.lat, MIN_LAT, MAX_LAT);
      const phi = THREE.MathUtils.degToRad(90 - clampedLat);
      const theta = THREE.MathUtils.degToRad(state.lon);

      lookTarget.set(
        500 * Math.sin(phi) * Math.cos(theta),
        500 * Math.cos(phi),
        500 * Math.sin(phi) * Math.sin(theta),
      );

      if (Math.abs(camera.fov - state.fov) > 0.01) {
        camera.fov = state.fov;
        camera.updateProjectionMatrix();
      }

      camera.lookAt(lookTarget);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUpOrCancel);
      canvas.removeEventListener('pointercancel', onPointerUpOrCancel);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      resizeObserver.disconnect();

      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [imageSrc, onBackToTopFloor, title]);

  return (
    <section
      className="view-layer view-layer--active panorama-view"
      aria-label={`${title} 360-degree panorama`}
      data-testid="panorama-view"
    >
      {/* Interactive Three.js WebGL canvas stage (time lighting rendered directly in GPU shader) */}
      <div
        ref={containerRef}
        className={`panorama-stage ${isDragging ? 'is-dragging' : ''}`}
        data-testid="panorama-canvas-container"
      />

      {/* Subtle loading shroud while equirectangular texture binds */}
      {!isLoaded && (
        <div className="panorama-loading" aria-live="polite">
          <span className="panorama-loading__ring" aria-hidden="true" />
          <span className="panorama-loading__text">INITIALIZING 360° SPACE</span>
        </div>
      )}

      {/* Clean, symmetrical top HUD */}
      <header className="view-hud-top">
        <div className="view-hud-left">
          <NavButton
            label="BACK TO TOP FLOOR"
            variant="secondary"
            onClick={onBackToTopFloor}
            testId="back-to-top-floor-btn"
            icon={
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path
                  d="M12.5 8H3.5M3.5 8L7.5 4M3.5 8L7.5 12"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
        </div>

        <div className="view-hud-center">
          <span className="hud-eyebrow">360° PANORAMA</span>
          <h2 className="hud-title">{title}</h2>
        </div>

        <div className="view-hud-right" aria-hidden="true" />
      </header>

      {/* Unified architectural bottom command dock (gesture cue + Time Slider + Zoom/Reset controls) */}
      <div className="panorama-bottom-stack">
        <div
          className={`panorama-hint ${hasInteracted ? 'panorama-hint--hidden' : ''}`}
          aria-hidden={hasInteracted}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.3" opacity="0.65" />
            <path
              d="M3 12H21M12 3C14.5 5.5 15.8 8.6 15.8 12C15.8 15.4 14.5 18.5 12 21C9.5 18.5 8.2 15.4 8.2 12C8.2 8.6 9.5 5.5 12 3Z"
              stroke="currentColor"
              strokeWidth="1.3"
              opacity="0.9"
            />
          </svg>
          <span className="panorama-hint__desktop">DRAG TO LOOK · SCROLL TO ZOOM</span>
          <span className="panorama-hint__mobile">SWIPE TO LOOK · PINCH TO ZOOM</span>
        </div>

        <div
          className="panorama-dock"
          role="toolbar"
          aria-label="Panorama lighting and camera controls"
          data-testid="panorama-dock"
        >
          <div className="panorama-dock__time">
            <TimeSlider value={timeValue} onChange={onTimeChange} compact />
          </div>

          <span className="panorama-dock__divider" aria-hidden="true" />

          <div
            className="panorama-dock__camera"
            role="group"
            aria-label="Panorama camera controls"
          >
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => adjustZoom(10)}
              aria-label="Zoom out"
              title="Zoom out"
              data-testid="pano-zoom-out"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 8H12.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => adjustZoom(-10)}
              aria-label="Zoom in"
              title="Zoom in"
              data-testid="pano-zoom-in"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M8 3.5V12.5M3.5 8H12.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className="dock-icon-btn dock-icon-btn--reset"
              onClick={resetView}
              aria-label="Reset camera view"
              title="Reset camera view"
              data-testid="pano-reset"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path
                  d="M12.5 8A4.5 4.5 0 1 1 11.18 4.82M12.5 3.5V5.8H10.2"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="dock-icon-btn__label">RESET</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

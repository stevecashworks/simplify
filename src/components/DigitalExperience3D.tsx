'use client';

import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Rocket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useTheme } from '../context/ThemeContext';
import type { ThemeId } from '../types';

const CYCLE_DURATION = 7.6;
const SWAY_CYCLE_DURATION = 16.0;

interface ThemePalette {
  bg: string;
  aluminum: number;
  aluminumDark: number;
  keycap: number;
  bezel: number;
  rocketHull: number;
  rocketDark: number;
  accent: number;
  accentHex: string;
  accentSoft: number;
  accentSoftHex: string;
  flameCore: number;
  flameMid: number;
  flameOuter: number;
  smoke: number;
  shadowOpacity: number;
  keyColor: number;
  hemiSky: number;
  hemiGround: number;
  isLight: boolean;
}

const PALETTES: Record<ThemeId, ThemePalette> = {
  dark: {
    bg: '#0b0e11',
    aluminum: 0x3b484f,
    aluminumDark: 0x1a2228,
    keycap: 0x12181c,
    bezel: 0x0b0f12,
    rocketHull: 0xf1f5f9,
    rocketDark: 0x1b2730,
    accent: 0x14b8a6,
    accentHex: '#14b8a6',
    accentSoft: 0x5eead4,
    accentSoftHex: '#5eead4',
    flameCore: 0xfffbeb,
    flameMid: 0x2dd4bf,
    flameOuter: 0x0d9488,
    smoke: 0x94a3b8,
    shadowOpacity: 0.62,
    keyColor: 0xfff6eb,
    hemiSky: 0xccfbf1,
    hemiGround: 0x0d1519,
    isLight: false,
  },
  light: {
    bg: '#f2f7f6',
    aluminum: 0xc5d6d4,
    aluminumDark: 0x89a3a0,
    keycap: 0x263837,
    bezel: 0x111f1e,
    rocketHull: 0xffffff,
    rocketDark: 0x1b2b2b,
    accent: 0x0f766e,
    accentHex: '#0f766e',
    accentSoft: 0x14b8a6,
    accentSoftHex: '#14b8a6',
    flameCore: 0xfef3c7,
    flameMid: 0x2dd4bf,
    flameOuter: 0x0f766e,
    smoke: 0xcbd5e1,
    shadowOpacity: 0.25,
    keyColor: 0xfffaf2,
    hemiSky: 0xccfbf1,
    hemiGround: 0xd9e6e4,
    isLight: true,
  },
  slate: {
    bg: '#0b141a',
    aluminum: 0x354d58,
    aluminumDark: 0x15252d,
    keycap: 0x0f1d24,
    bezel: 0x091217,
    rocketHull: 0xf1f5f9,
    rocketDark: 0x14242b,
    accent: 0x2dd4bf,
    accentHex: '#2dd4bf',
    accentSoft: 0x99f6e4,
    accentSoftHex: '#99f6e4',
    flameCore: 0xfffbeb,
    flameMid: 0x5eead4,
    flameOuter: 0x0d9488,
    smoke: 0x94a3b8,
    shadowOpacity: 0.6,
    keyColor: 0xfff6eb,
    hemiSky: 0x99f6e4,
    hemiGround: 0x091418,
    isLight: false,
  },
};

const _dummy = new THREE.Object3D();
const _vec3 = new THREE.Vector3();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Slow, subtle yaw sway with gentle dwell pauses across front 3/4 angles
 * so the back of the laptop is never exposed.
 */
function getSubtleSwayAngle(elapsed: number): number {
  const t = ((elapsed % SWAY_CYCLE_DURATION) + SWAY_CYCLE_DURATION) % SWAY_CYCLE_DURATION;
  const left = -0.26;
  const center = 0.0;
  const right = 0.24;

  // 0..2.6 pause center | 2.6..5.4 glide left | 5.4..7.8 pause left
  // 7.8..10.8 glide right | 10.8..13.2 pause right | 13.2..16.0 glide center
  if (t < 2.6) return center;
  if (t < 5.4) return THREE.MathUtils.lerp(center, left, smoothstep(2.6, 5.4, t));
  if (t < 7.8) return left;
  if (t < 10.8) return THREE.MathUtils.lerp(left, right, smoothstep(7.8, 10.8, t));
  if (t < 13.2) return right;
  return THREE.MathUtils.lerp(right, center, smoothstep(13.2, 16.0, t));
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 240);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrushedMetalRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle directional brushed grain
  for (let y = 0; y < 256; y++) {
    const shade = 52 + ((y * 37) % 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRocketHullTexture(palette: ThemePalette): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette.isLight ? '#fcfdff' : '#f1f5f9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal aerospace panel seam lines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
  ctx.lineWidth = 2;
  [120, 210, 320, 410].forEach((yy) => {
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(512, yy);
    ctx.stroke();
  });

  // Vertical rivet/seam lines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.08)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Crisp studio-blue racing stripe bands
  ctx.fillStyle = palette.accentHex;
  ctx.fillRect(0, 148, 512, 16);
  ctx.fillStyle = palette.accentSoftHex;
  ctx.fillRect(0, 168, 512, 5);

  // Minimalist vertical emblem stripe along front & back
  [128, 384].forEach((cx) => {
    ctx.fillStyle = palette.accentHex;
    ctx.fillRect(cx - 5, 226, 10, 165);
    ctx.fillStyle = '#0f172a';
    ctx.globalAlpha = 0.72;
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIMPLIFY', cx, 444);
    ctx.globalAlpha = 1;
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalPadTexture(palette: ThemePalette): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Luminous radial core glow
  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 240);
  grad.addColorStop(0, palette.accentSoftHex);
  grad.addColorStop(0.28, palette.isLight ? 'rgba(15, 118, 110, 0.55)' : 'rgba(20, 184, 166, 0.62)');
  grad.addColorStop(0.68, palette.isLight ? 'rgba(20, 184, 166, 0.16)' : 'rgba(20, 184, 166, 0.15)');
  grad.addColorStop(1, 'rgba(20, 184, 166, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Precision crosshair calibration arcs
  ctx.strokeStyle = palette.accentSoftHex;
  ctx.lineWidth = 4;
  [105, 168, 220].forEach((r, idx) => {
    ctx.globalAlpha = idx === 1 ? 0.75 : 0.4;
    ctx.setLineDash(idx === 2 ? [18, 12] : []);
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 65, 256 + Math.sin(a) * 65);
    ctx.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScreenConsoleTexture(palette: ThemePalette): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  // Deep crisp OLED backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, palette.bg === '#0b141a' ? '#071014' : '#080e11');
  bg.addColorStop(1, palette.bg === '#0b141a' ? '#0d2229' : '#0d1a1f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 480);

  // Faint radial horizon glow directly behind the launching rocket
  const glow = ctx.createRadialGradient(384, 340, 20, 384, 340, 310);
  glow.addColorStop(0, palette.isLight ? 'rgba(15, 118, 110, 0.36)' : 'rgba(20, 184, 166, 0.38)');
  glow.addColorStop(1, 'rgba(20, 184, 166, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 768, 480);

  // Minimalist grid backdrop
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 48; x < 768; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 480);
    ctx.stroke();
  }
  for (let y = 48; y < 480; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }

  // Top bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, 768, 44);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.fillRect(0, 44, 768, 1.5);
  ['#64748b', '#475569', '#334155'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(28 + i * 20, 22, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px monospace';
  ctx.fillText('simplify.dev  /  launch-control', 108, 27);

  // Left code panel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.roundRect(32, 74, 210, 178, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const codeLines: Array<[string, string]> = [
    ['const idea =', palette.accentSoftHex],
    ['  await capture();', '#cbd5e1'],
    ['const app =', palette.accentSoftHex],
    ['  engineer(idea);', '#cbd5e1'],
    ['', '#cbd5e1'],
    ['launch(app, {', palette.accentHex],
    ['  ready: true', '#5eead4'],
    ['});', palette.accentHex],
  ];
  ctx.font = '500 13px monospace';
  codeLines.forEach(([line, col], i) => {
    ctx.fillStyle = col;
    ctx.fillText(line, 48, 104 + i * 19);
  });

  // Right orbital trajectory widget
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.roundRect(526, 74, 210, 178, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 11px monospace';
  ctx.fillText('TRAJECTORY', 544, 100);
  ctx.strokeStyle = palette.accentSoftHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(548, 214);
  ctx.quadraticCurveTo(604, 188, 706, 114);
  ctx.stroke();
  ctx.fillStyle = palette.accentSoftHex;
  ctx.beginPath();
  ctx.arc(706, 114, 5, 0, Math.PI * 2);
  ctx.fill();

  // Center orbital target rings behind rocket
  ctx.strokeStyle = palette.accentSoftHex;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(384, 240, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(384, 240, 146, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Bottom status bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(32, 412, 704, 42, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.stroke();
  ctx.fillStyle = palette.accentSoftHex;
  ctx.font = '700 13px sans-serif';
  ctx.fillText('STATUS:  IGNITION SEQUENCE READY', 54, 438);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WEB · MOBILE · BLOCKCHAIN', 714, 438);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function DigitalExperience3D({ variant = 'card' }: { variant?: 'card' | 'background' }) {
  const isBg = variant === 'background';
  const { publicTheme } = useTheme();
  const mountRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<ThemeId>(publicTheme);
  const playingRef = useRef(true);
  const launchNowRef = useRef<(() => void) | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const applyThemeRef = useRef<((theme: ThemeId) => void) | null>(null);

  const [controlsOpen, setControlsOpen] = useState(!isBg);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    themeRef.current = publicTheme;
    applyThemeRef.current?.(publicTheme);
  }, [publicTheme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isMobileDevice =
      window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
    const lowPowerMode = isSoftwareGl || isMobileDevice;
    const initialPalette = PALETTES[themeRef.current] || PALETTES.dark;
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialPalette.bg);
    scene.fog = new THREE.Fog(initialPalette.bg, 11, 26);

    const camera = new THREE.PerspectiveCamera(isBg ? 36 : 34, width / height, 0.1, 60);
    const getFramedView = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      if (isBg && aspect >= 1.25) {
        // Push the scene visually right so the left side stays clear for hero typography
        return {
          pos: new THREE.Vector3(1.55, 2.55, 5.75),
          target: new THREE.Vector3(-1.35, 1.05, 0),
        };
      }
      if (isBg) {
        // Shift camera target gently right so the laptop and rocket sit on the left side on mobile without clipping
        return {
          pos: new THREE.Vector3(1.9, 2.55, 7.4),
          target: new THREE.Vector3(0.58, 1.0, 0),
        };
      }
      return {
        pos: new THREE.Vector3(3.1, 2.55, 5.25),
        target: new THREE.Vector3(0, 1.05, 0),
      };
    };
    const initialView = getFramedView(width, height);
    let defaultCamPos = initialView.pos;
    let defaultTarget = initialView.target;
    camera.position.copy(defaultCamPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !lowPowerMode,
      powerPreference: isMobileDevice ? 'low-power' : 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(lowPowerMode ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !lowPowerMode;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Studio HDR reflections (disposed cleanly after baking)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm/cool 3-point product studio lighting
    const hemiLight = new THREE.HemisphereLight(
      initialPalette.hemiSky,
      initialPalette.hemiGround,
      1.05
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialPalette.keyColor, 2.35);
    keyLight.position.set(4.5, 8.5, 5);
    keyLight.castShadow = !lowPowerMode;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialPalette.accentSoft, 1.5);
    rimLight.position.set(-4.5, 3.8, -4.5);
    scene.add(rimLight);

    // Real-time exhaust glow light bouncing off the brushed aluminum deck & screen
    const engineLight = new THREE.PointLight(initialPalette.flameMid, 1.8, 7.5);
    engineLight.position.set(0, 0.5, 0.15);
    scene.add(engineLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    const disableBgTouchDrag = isBg && isMobileDevice;
    controls.enabled = !disableBgTouchDrag;
    controls.enableDamping = !lowPowerMode;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.34;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minAzimuthAngle = -0.62;
    controls.maxAzimuthAngle = 0.62;
    controls.target.copy(defaultTarget);
    controls.update();

    if (disableBgTouchDrag) {
      // Allow smooth native vertical scrolling on touch screens over the full-bleed hero
      renderer.domElement.style.touchAction = 'pan-y';
      renderer.domElement.style.pointerEvents = 'none';
    }

    let camResetting = false;
    const onControlStart = () => {
      camResetting = false;
    };
    controls.addEventListener('start', onControlStart);
    resetViewRef.current = () => {
      camResetting = true;
    };

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();
    const brushedRoughTex = createBrushedMetalRoughnessTexture();
    let hullTex = createRocketHullTexture(initialPalette);
    let portalTex = createPortalPadTexture(initialPalette);
    let screenTex = createScreenConsoleTexture(initialPalette);
    hullTex.anisotropy = maxAniso;
    portalTex.anisotropy = maxAniso;
    screenTex.anisotropy = maxAniso;

    // Materials with crisp roughness & metalness contrast
    const aluminumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: initialPalette.aluminum,
        metalness: 0.9,
        roughness: 0.28,
        roughnessMap: brushedRoughTex,
        anisotropy: 0.6,
        clearcoat: 0.18,
        clearcoatRoughness: 0.35,
      })
    );
    const aluminumDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.aluminumDark,
        metalness: 0.86,
        roughness: 0.32,
      })
    );
    const keycapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.keycap,
        metalness: 0.12,
        roughness: 0.62,
      })
    );
    const bezelMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: initialPalette.bezel,
        metalness: 0.1,
        roughness: 0.14,
        clearcoat: 0.9,
      })
    );
    const screenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.82,
        roughness: 0.18,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const portalMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const rocketHullMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: initialPalette.rocketHull,
        map: hullTex,
        metalness: 0.18,
        roughness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    const rocketDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.rocketDark,
        metalness: 0.86,
        roughness: 0.24,
      })
    );
    const accentMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: initialPalette.accent,
        metalness: 0.34,
        roughness: 0.18,
        clearcoat: 0.95,
        emissive: initialPalette.accent,
        emissiveIntensity: 0.32,
      })
    );
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.accentSoft,
        metalness: 0.6,
        roughness: 0.18,
        emissive: initialPalette.accentSoft,
        emissiveIntensity: 0.72,
      })
    );
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: initialPalette.accentSoft,
        metalness: 0.05,
        roughness: 0.06,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.55 : 0.95,
        ior: 1.54,
        thickness: 0.22,
        clearcoat: 1.0,
      })
    );
    const flameCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.flameCore,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      })
    );
    const flameMidMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.flameMid,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    const flameOuterMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.flameOuter,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const smokeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.smoke,
        roughness: 0.95,
        metalness: 0.0,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    const sparkMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.flameCore,
      })
    );
    const shockMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.accentSoft,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: initialPalette.shadowOpacity,
        depthWrite: false,
      })
    );

    // --- Shared Root Group so Laptop & Rocket sway gently together ---
    const sceneRoot = new THREE.Group();
    scene.add(sceneRoot);

    // --- Grounded Contact Shadow ---
    const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 5.2)), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.04;
    sceneRoot.add(shadowPlane);

    // --- 1. Precision-Machined Studio Laptop ---
    const laptop = new THREE.Group();
    sceneRoot.add(laptop);

    const baseW = 3.25;
    const baseD = 2.18;
    const baseShape = createRoundedRectShape(baseW, baseD, 0.14);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.024,
        bevelSegments: 4,
      })
    );
    baseGeo.rotateX(-Math.PI / 2);
    baseGeo.center();
    const baseMesh = new THREE.Mesh(baseGeo, aluminumMat);
    baseMesh.position.y = 0.095;
    baseMesh.castShadow = !isSoftwareGl;
    baseMesh.receiveShadow = !isSoftwareGl;
    laptop.add(baseMesh);

    // 4 machined rubber corner feet
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 18));
    [
      [-1.32, -0.82],
      [1.32, -0.82],
      [-1.32, 0.82],
      [1.32, 0.82],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, bezelMat);
      foot.position.set(fx, 0.015, fz);
      laptop.add(foot);
    });

    // Recessed keyboard well tray
    const wellGeo = trackGeo(new THREE.BoxGeometry(2.78, 0.018, 1.08));
    const wellMesh = new THREE.Mesh(wellGeo, aluminumDarkMat);
    wellMesh.position.set(0, 0.168, -0.25);
    wellMesh.receiveShadow = !isSoftwareGl;
    laptop.add(wellMesh);

    // Sculpted InstancedMesh keyboard (60 keys, subtle recessed deck detail)
    const keyGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.026, 0.16));
    const KEY_COLS = 12;
    const KEY_ROWS = 5;
    const keysInst = new THREE.InstancedMesh(keyGeo, keycapMat, KEY_COLS * KEY_ROWS);
    let kIdx = 0;
    for (let r = 0; r < KEY_ROWS; r++) {
      for (let c = 0; c < KEY_COLS; c++) {
        const kx = -1.21 + c * 0.22;
        const kz = -0.68 + r * 0.21;
        // Skip the very center 4 keys slightly depressed inside the launch portal ring
        const dist = Math.hypot(kx, kz + 0.02);
        const ky = dist < 0.56 ? 0.17 : 0.184;
        _dummy.position.set(kx, ky, kz);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        keysInst.setMatrixAt(kIdx++, _dummy.matrix);
      }
    }
    keysInst.instanceMatrix.needsUpdate = true;
    keysInst.computeBoundingSphere();
    keysInst.receiveShadow = !isSoftwareGl;
    laptop.add(keysInst);

    // Chamfered glass trackpad
    const trackpadGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.014, 0.62));
    const trackpad = new THREE.Mesh(trackpadGeo, aluminumDarkMat);
    trackpad.position.set(0, 0.172, 0.67);
    laptop.add(trackpad);

    // Front thumb notch indent
    const notch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.06)),
      bezelMat
    );
    notch.position.set(0, 0.145, baseD / 2 + 0.01);
    laptop.add(notch);

    // Machined cylindrical hinge barrel along rear edge
    const hinge = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 2.55, 24)),
      aluminumDarkMat
    );
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.175, -baseD / 2 + 0.05);
    laptop.add(hinge);

    // Display Lid pivoted at hinge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.175, -baseD / 2 + 0.05);
    lidPivot.rotation.x = -0.26; // Crisp ~105° studio open angle

    const lidH = 2.08;
    const lidShape = createRoundedRectShape(baseW, lidH, 0.14);
    const lidGeo = trackGeo(
      new THREE.ExtrudeGeometry(lidShape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
    );
    lidGeo.center();
    const lidShell = new THREE.Mesh(lidGeo, aluminumMat);
    lidShell.position.set(0, lidH / 2 + 0.04, -0.02);
    lidShell.castShadow = !isSoftwareGl;
    lidShell.receiveShadow = !isSoftwareGl;
    lidPivot.add(lidShell);

    // Recessed glossy bezel
    const bezelMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.12, 1.96, 0.025)),
      bezelMat
    );
    bezelMesh.position.set(0, lidH / 2 + 0.04, 0.032);
    lidPivot.add(bezelMesh);

    // Active OLED launch console screen
    const screenPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.94, 1.8)),
      screenMat
    );
    screenPlane.position.set(0, lidH / 2 + 0.04, 0.048);
    lidPivot.add(screenPlane);

    // Tiny machined webcam dot
    const camDot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 14)),
      aluminumDarkMat
    );
    camDot.rotation.x = Math.PI / 2;
    camDot.position.set(0, lidH - 0.01, 0.048);
    lidPivot.add(camDot);

    laptop.add(lidPivot);

    // --- 2. Luminous Launch Portal Ring on the Laptop Deck ---
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 0.21, -0.02);

    const portalGlowDisc = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.75, 1.75)),
      portalMat
    );
    portalGlowDisc.rotation.x = -Math.PI / 2;
    portalGroup.add(portalGlowDisc);

    const outerPortalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.68, 0.024, 14, 64)),
      ringMat
    );
    outerPortalRing.rotation.x = Math.PI / 2;
    outerPortalRing.position.y = 0.016;
    portalGroup.add(outerPortalRing);

    const innerPortalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.46, 0.015, 12, 48)),
      accentMat
    );
    innerPortalRing.rotation.x = Math.PI / 2;
    innerPortalRing.position.y = 0.024;
    portalGroup.add(innerPortalRing);

    // Expanding shockwave ring during ignition
    const shockwaveRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.46, 0.56, 64)),
      shockMat
    );
    shockwaveRing.rotation.x = -Math.PI / 2;
    shockwaveRing.position.y = 0.032;
    portalGroup.add(shockwaveRing);

    laptop.add(portalGroup);

    // --- 3. High-Detail Aerospace Rocket ---
    const rocket = new THREE.Group();
    rocket.position.set(0, 0.42, -0.02);
    sceneRoot.add(rocket);

    // Smooth ogive Lathe fuselage (48 radial segments for razor-clean reflections)
    const hullPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.18, 0.02),
      new THREE.Vector2(0.24, 0.14),
      new THREE.Vector2(0.285, 0.42),
      new THREE.Vector2(0.295, 0.92),
      new THREE.Vector2(0.275, 1.24),
      new THREE.Vector2(0.22, 1.5),
      new THREE.Vector2(0.135, 1.72),
      new THREE.Vector2(0.055, 1.88),
      new THREE.Vector2(0.012, 1.96),
      new THREE.Vector2(0.0, 1.98),
    ];
    const hullGeo = trackGeo(new THREE.LatheGeometry(hullPts, 48));
    const hullMesh = new THREE.Mesh(hullGeo, rocketHullMat);
    hullMesh.castShadow = !isSoftwareGl;
    hullMesh.receiveShadow = !isSoftwareGl;
    rocket.add(hullMesh);

    // Anodized blue nose cap cone + sensor tip spike
    const noseCapPts = [
      new THREE.Vector2(0.0, 1.98),
      new THREE.Vector2(0.06, 1.87),
      new THREE.Vector2(0.142, 1.71),
      new THREE.Vector2(0.205, 1.55),
      new THREE.Vector2(0.18, 1.55),
    ];
    const noseCap = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(noseCapPts, 40)),
      accentMat
    );
    noseCap.castShadow = !isSoftwareGl;
    rocket.add(noseCap);

    const tipSpike = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.02, 0.16, 12)),
      rocketDarkMat
    );
    tipSpike.position.y = 2.04;
    rocket.add(tipSpike);

    // Carbon/titanium interstage band & collar trim rings
    const interstage = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.298, 0.298, 0.11, 48)),
      rocketDarkMat
    );
    interstage.position.y = 0.88;
    rocket.add(interstage);

    const collarUpper = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.285, 0.014, 12, 48)),
      aluminumMat
    );
    collarUpper.rotation.x = Math.PI / 2;
    collarUpper.position.y = 1.18;
    rocket.add(collarUpper);

    const collarLower = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.258, 0.016, 12, 48)),
      rocketDarkMat
    );
    collarLower.rotation.x = Math.PI / 2;
    collarLower.position.y = 0.22;
    rocket.add(collarLower);

    // Chamfered cockpit porthole with curved optical glass dome
    const portGroup = new THREE.Group();
    portGroup.position.set(0, 1.24, 0.268);
    portGroup.rotation.x = -0.14;
    const portRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.095, 0.022, 16, 36)),
      rocketDarkMat
    );
    portGroup.add(portRim);
    const portBack = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.088, 28)),
      accentMat
    );
    portBack.position.z = -0.008;
    portGroup.add(portBack);
    const portDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.088, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      glassMat
    );
    portDome.rotation.x = Math.PI / 2;
    portDome.scale.set(1, 1, 0.55);
    portGroup.add(portDome);
    rocket.add(portGroup);

    // 4 swept beveled delta aerospace fins + anodized blue leading edge accents
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0.02);
    finShape.lineTo(0.26, -0.12);
    finShape.lineTo(0.32, -0.28);
    finShape.lineTo(0.04, -0.12);
    finShape.lineTo(0.0, 0.56);
    finShape.closePath();
    const finGeo = trackGeo(
      new THREE.ExtrudeGeometry(finShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      })
    );
    finGeo.translate(0, 0, -0.018);

    const strakeGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.42, 6, 14));
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2 + Math.PI / 4;
      const finHolder = new THREE.Group();
      finHolder.rotation.y = a;

      const fin = new THREE.Mesh(finGeo, accentMat);
      fin.position.set(0.22, 0.24, 0);
      fin.castShadow = !isSoftwareGl;
      finHolder.add(fin);

      // Machined landing fairing strake
      const strake = new THREE.Mesh(strakeGeo, rocketDarkMat);
      strake.position.set(0.245, 0.36, 0);
      finHolder.add(strake);

      rocket.add(finHolder);
    }

    // Authentic curved Lathe engine bell nozzle
    const nozzlePts = [
      new THREE.Vector2(0.08, 0.04),
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.165, -0.11),
      new THREE.Vector2(0.195, -0.22),
      new THREE.Vector2(0.175, -0.22),
      new THREE.Vector2(0.075, -0.02),
    ];
    const nozzle = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(nozzlePts, 32)),
      rocketDarkMat
    );
    nozzle.castShadow = !isSoftwareGl;
    rocket.add(nozzle);

    // 3-layer volumetric exhaust plume
    const plumeGroup = new THREE.Group();
    plumeGroup.position.y = -0.21;

    const corePlume = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.1, 0.68, 22)),
      flameCoreMat
    );
    corePlume.rotation.x = Math.PI;
    corePlume.position.y = -0.32;

    const midPlume = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.165, 1.12, 26)),
      flameMidMat
    );
    midPlume.rotation.x = Math.PI;
    midPlume.position.y = -0.54;

    const outerPlume = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 1.48, 28)),
      flameOuterMat
    );
    outerPlume.rotation.x = Math.PI;
    outerPlume.position.y = -0.7;

    plumeGroup.add(outerPlume, midPlume, corePlume);
    rocket.add(plumeGroup);

    // --- 4. Instanced Billowing Deck Smoke & Rising Sparks ---
    const SMOKE_COUNT = isMobileDevice ? 12 : 28;
    const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(0.17, isMobileDevice ? 0 : 1));
    const smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_COUNT);
    smokeInst.frustumCulled = false;
    const smokeSeeds = Array.from({ length: SMOKE_COUNT }, (_, i) => ({
      angle: (i / SMOKE_COUNT) * Math.PI * 2 + (i % 3) * 0.22,
      baseRadius: 0.16 + (i % 5) * 0.08,
      speed: 0.62 + (i % 4) * 0.18,
      phase: i / SMOKE_COUNT,
      size: 0.72 + (i % 4) * 0.24,
    }));
    laptop.add(smokeInst);

    const SPARK_COUNT = isMobileDevice ? 10 : 24;
    const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.028, 0));
    const sparksInst = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
    sparksInst.frustumCulled = false;
    const sparkSeeds = Array.from({ length: SPARK_COUNT }, (_, i) => ({
      angle: (i / SPARK_COUNT) * Math.PI * 2 * 1.7,
      spread: 0.12 + (i % 6) * 0.08,
      speed: 1.4 + (i % 5) * 0.35,
      phase: (i * 0.37) % 1,
    }));
    laptop.add(sparksInst);

    if (!isSoftwareGl && !isMobileDevice) {
      renderer.compile(scene, camera);
    }

    // Live theme sync
    applyThemeRef.current = (theme: ThemeId) => {
      const p = PALETTES[theme] || PALETTES.dark;
      scene.background = new THREE.Color(p.bg);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.set(p.bg);
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      keyLight.color.setHex(p.keyColor);
      rimLight.color.setHex(p.accentSoft);
      aluminumMat.color.setHex(p.aluminum);
      aluminumDarkMat.color.setHex(p.aluminumDark);
      keycapMat.color.setHex(p.keycap);
      bezelMat.color.setHex(p.bezel);
      rocketHullMat.color.setHex(p.rocketHull);
      rocketDarkMat.color.setHex(p.rocketDark);
      accentMat.color.setHex(p.accent);
      accentMat.emissive.setHex(p.accent);
      ringMat.color.setHex(p.accentSoft);
      ringMat.emissive.setHex(p.accentSoft);
      glassMat.color.setHex(p.accentSoft);
      flameCoreMat.color.setHex(p.flameCore);
      flameMidMat.color.setHex(p.flameMid);
      flameOuterMat.color.setHex(p.flameOuter);
      smokeMat.color.setHex(p.smoke);
      sparkMat.color.setHex(p.flameCore);
      shockMat.color.setHex(p.accentSoft);
      shadowMat.opacity = p.shadowOpacity;

      const oldHull = hullTex;
      hullTex = createRocketHullTexture(p);
      hullTex.anisotropy = maxAniso;
      rocketHullMat.map = hullTex;
      rocketHullMat.needsUpdate = true;
      oldHull.dispose();

      const oldPortal = portalTex;
      portalTex = createPortalPadTexture(p);
      portalTex.anisotropy = maxAniso;
      portalMat.map = portalTex;
      portalMat.needsUpdate = true;
      oldPortal.dispose();

      const oldScreen = screenTex;
      screenTex = createScreenConsoleTexture(p);
      screenTex.anisotropy = maxAniso;
      screenMat.map = screenTex;
      screenMat.emissiveMap = screenTex;
      screenMat.needsUpdate = true;
      oldScreen.dispose();
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(180, Math.floor(entry.contentRect.width));
        const h = Math.max(180, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        const framed = getFramedView(w, h);
        defaultCamPos = framed.pos;
        defaultTarget = framed.target;
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let inViewport = true;
    let pageVisible = !document.hidden;
    let lastDrawTime = 0;
    let cycleTime = 0.6;
    const mobileFrameIntervalMs = isMobileDevice ? 33 : 0; // ~30fps cap on mobile keeps scrolling silky smooth
    const clock = new THREE.Clock();
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const scheduleNext = () => {
      if (disposed || !inViewport || !pageVisible) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const resumeLoop = () => {
      if (disposed || !inViewport || !pageVisible || frameId) return;
      clock.getDelta(); // avoid large jump after pausing
      lastDrawTime = 0;
      frameId = requestAnimationFrame(tick);
    };

    const pauseLoop = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        frameId = 0;
      }
    };

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inViewport = entry.isIntersecting;
              if (inViewport) resumeLoop();
              else pauseLoop();
            },
            { threshold: 0.01 }
          )
        : null;
    intersectionObserver?.observe(container);

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible) resumeLoop();
      else pauseLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    launchNowRef.current = () => {
      cycleTime = 1.85;
      resumeLoop();
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyFrame(t: number, elapsed: number) {
      // Subtle, slow paused sway so the laptop shows sleek 3/4 angles without ever revealing its back
      sceneRoot.rotation.y = getSubtleSwayAngle(elapsed);

      // Gentle rotation of portal rings
      outerPortalRing.rotation.z = elapsed * 0.55;
      innerPortalRing.rotation.z = -elapsed * 0.9;

      // Rocket stays visible in every single phase of the loop!
      rocket.visible = true;
      rocket.scale.setScalar(1);

      if (t < 1.8) {
        // Phase 1: Hovering ready above the glowing portal
        const bob = Math.sin(elapsed * 2.2) * 0.045;
        rocket.position.set(0, 0.48 + bob, -0.02);
        rocket.rotation.set(0, elapsed * 0.35, 0);

        const idlePulse = 0.32 + Math.sin(elapsed * 18) * 0.05;
        plumeGroup.scale.set(0.66, idlePulse, 0.66);
        engineLight.intensity = 1.65 + Math.sin(elapsed * 12) * 0.25;
        engineLight.position.set(0, 0.36, 0);
        portalMat.opacity = 0.78 + Math.sin(elapsed * 3) * 0.1;
        shockMat.opacity = 0;
        smokeInst.visible = false;
        sparksInst.visible = false;
      } else if (t < 2.95) {
        // Phase 2: Pre-launch ignition throttle & deck shockwave
        const u = smoothstep(1.8, 2.95, t);
        const shake = u * 0.022;
        rocket.position.set(
          Math.sin(elapsed * 64) * shake,
          0.48 + u * 0.08,
          -0.02 + Math.cos(elapsed * 58) * shake
        );
        rocket.rotation.set(0, elapsed * 0.45, 0);

        const flicker = 0.92 + Math.sin(elapsed * 44) * 0.12;
        plumeGroup.scale.set(0.84 + u * 0.22, (0.4 + u * 0.85) * flicker, 0.84 + u * 0.22);
        engineLight.intensity = 2.6 + u * 4.8;
        engineLight.position.set(0, 0.42, 0.08);
        portalMat.opacity = 0.98;

        const wave = easeOutCubic(u);
        const s = 1 + wave * 2.0;
        shockwaveRing.scale.set(s, s, 1);
        shockMat.opacity = (1 - wave) * 0.68;

        smokeInst.visible = true;
        sparksInst.visible = true;
        updateParticles(u, t - 1.8, 1);
      } else if (t < 4.95) {
        // Phase 3: Smooth dramatic liftoff peaking well inside the hero frame
        const u = smoothstep(2.95, 4.95, t);
        const arc = easeOutCubic(u);
        const heightY = 0.56 + arc * 1.48; // Peaks cleanly at y ≈ 2.04 — always fully visible
        rocket.position.set(0, heightY, -0.02);
        rocket.rotation.set(0, elapsed * 0.55 + u * 0.8, 0);

        const flicker = 0.92 + Math.sin(elapsed * 48) * 0.14;
        const plumeLen = (1.28 - u * 0.28) * flicker;
        plumeGroup.scale.set(1.0, Math.max(0.55, plumeLen), 1.0);

        const deckFade = 1 - smoothstep(0.15, 0.85, u);
        engineLight.intensity = 2.2 + deckFade * 4.6;
        engineLight.position.set(0, Math.min(2.0, heightY - 0.15), 0.1);
        portalMat.opacity = 0.58 + deckFade * 0.42;
        shockMat.opacity = 0;

        smokeInst.visible = deckFade > 0.04;
        sparksInst.visible = deckFade > 0.04;
        if (smokeInst.visible) {
          updateParticles(1, t - 1.8, deckFade);
        }
      } else {
        // Phase 4: Controlled graceful hover & soft powered descent back to the portal
        const u = smoothstep(4.95, 7.6, t);
        const descent = smoothstep(0.18, 0.96, u);
        const heightY = THREE.MathUtils.lerp(2.04, 0.48, descent) + Math.sin(elapsed * 2.6) * 0.025 * (1 - descent);
        rocket.position.set(0, heightY, -0.02);
        rocket.rotation.set(0, elapsed * 0.35, 0);

        const flicker = 0.92 + Math.sin(elapsed * 32) * 0.09;
        const plumeLen = THREE.MathUtils.lerp(0.88, 0.34, descent) * flicker;
        plumeGroup.scale.set(0.76, plumeLen, 0.76);

        engineLight.intensity = THREE.MathUtils.lerp(2.6, 1.65, descent);
        engineLight.position.set(0, Math.min(1.8, heightY - 0.12), 0.05);
        portalMat.opacity = 0.65 + descent * 0.16;
        shockMat.opacity = 0;

        const touchSmoke = smoothstep(0.72, 0.9, u) * (1 - smoothstep(0.92, 1.0, u));
        smokeInst.visible = touchSmoke > 0.02;
        sparksInst.visible = false;
        if (smokeInst.visible) {
          updateParticles(0.55, u * 2.2, touchSmoke);
        }
      }
    }

    function updateParticles(intensity: number, lt: number, fade: number) {
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const sd = smokeSeeds[i];
        const age = (lt * sd.speed + sd.phase) % 1;
        const r = sd.baseRadius + age * 1.18;
        _dummy.position.set(
          Math.cos(sd.angle) * r,
          0.24 + age * 0.48,
          -0.02 + Math.sin(sd.angle) * r * 0.72
        );
        const sc = Math.sin(age * Math.PI) * sd.size * intensity * fade * 1.35;
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.rotation.set(age * 2, sd.angle, 0);
        _dummy.updateMatrix();
        smokeInst.setMatrixAt(i, _dummy.matrix);
      }
      smokeInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparkSeeds[i];
        const age = (lt * sp.speed + sp.phase) % 1;
        const r = sp.spread + age * 0.85;
        _dummy.position.set(
          Math.cos(sp.angle) * r,
          0.28 + Math.sin(age * Math.PI) * 0.62,
          -0.02 + Math.sin(sp.angle) * r * 0.78
        );
        const sc = (1 - age) * intensity * fade * 1.2;
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.rotation.set(age * 5, sp.angle, 0);
        _dummy.updateMatrix();
        sparksInst.setMatrixAt(i, _dummy.matrix);
      }
      sparksInst.instanceMatrix.needsUpdate = true;
    }

    function tick(now = performance.now()) {
      frameId = 0;
      if (disposed || !inViewport || !pageVisible) return;

      if (mobileFrameIntervalMs > 0 && lastDrawTime > 0 && now - lastDrawTime < mobileFrameIntervalMs) {
        scheduleNext();
        return;
      }
      lastDrawTime = now;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (prefersReduced) {
        applyFrame(2.5, 0);
      } else {
        if (playingRef.current) {
          cycleTime = (cycleTime + delta) % CYCLE_DURATION;
        }
        applyFrame(cycleTime, elapsed);
      }

      if (camResetting) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, defaultTarget.x, 5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, defaultTarget.y, 5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, defaultTarget.z, 5, delta);
        _vec3.copy(camera.position).sub(defaultCamPos);
        if (_vec3.lengthSq() < 0.001) camResetting = false;
      }

      if (controls.enabled) {
        controls.update();
      }
      renderer.render(scene, camera);

      scheduleNext();
    }

    tick();

    return () => {
      disposed = true;
      pauseLoop();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      envTarget.dispose();
      brushedRoughTex.dispose();
      hullTex.dispose();
      portalTex.dispose();
      screenTex.dispose();
      shadowTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      launchNowRef.current = null;
      resetViewRef.current = null;
      applyThemeRef.current = null;
    };
  }, []);

  return (
    <div
      className={
        isBg
          ? 'relative flex h-full w-full flex-col overflow-hidden'
          : 'relative flex h-[360px] w-full flex-col overflow-hidden rounded-2xl border sm:h-[420px] lg:h-[440px]'
      }
      style={
        isBg
          ? { backgroundColor: 'var(--bg-canvas)' }
          : {
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }
      }
    >
      {/* Isolated empty WebGL container */}
      <div
        ref={mountRef}
        role="img"
        aria-label="Interactive 3D aerospace rocket launching from a brushed aluminum studio laptop. We make your ideas kick off."
        className="h-full w-full flex-1 cursor-grab active:cursor-grabbing"
      />

      {/* Minimal static caption (hidden in background mode so hero eyebrow stays clear) */}
      {!isBg && (
        <div
          className="pointer-events-none absolute left-3.5 top-3.5 rounded-md border px-2.5 py-1 text-[11px] font-medium"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
            color: 'var(--text-secondary)',
          }}
        >
          Interactive 3D · Drag to orbit
        </div>
      )}

      {/* Collapsible bottom dock */}
      <div
        className={
          isBg
            ? 'pointer-events-none absolute bottom-5 right-5 z-20 flex flex-col items-end sm:bottom-6 sm:right-8'
            : 'pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center px-3'
        }
      >
        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          aria-expanded={controlsOpen}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] font-medium transition-opacity hover:opacity-90"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
            color: 'var(--text-muted)',
          }}
        >
          {controlsOpen ? (
            <>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
              Hide 3D Controls
            </>
          ) : (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              3D Controls
            </>
          )}
        </button>

        {controlsOpen && (
          <div
            className="pointer-events-auto flex items-center gap-2 rounded-lg border px-2.5 py-1.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
              color: 'var(--text-primary)',
            }}
          >
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause animation' : 'Play animation'}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-opacity hover:opacity-80"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {playing ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(true);
                launchNowRef.current?.();
              }}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[11px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <Rocket className="h-3 w-3" aria-hidden="true" />
              Launch Now
            </button>

            <button
              type="button"
              onClick={() => resetViewRef.current?.()}
              aria-label="Reset 3D view"
              title="Reset view"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-opacity hover:opacity-80"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

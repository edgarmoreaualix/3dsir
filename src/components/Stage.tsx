import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Stars } from '@react-three/drei';
import {
  EffectComposer,
  Bloom,
  Vignette,
  Noise,
  ChromaticAberration,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { COLORS } from '../lib/palette';
import { useApp } from '../store';
import { SCENE_META } from '../scenes/registry';
import { smoothstep } from '../lib/math';
import YieldSurface from '../scenes/YieldSurface';
import RiskReturnGalaxy from '../scenes/RiskReturnGalaxy';
import IndexCityscape from '../scenes/IndexCityscape';
import PriceMountains from '../scenes/PriceMountains';

const TIMELINE_PERIOD = 16; // seconds for a full playthrough

/** Smoothly flies the camera to each scene's framing, then hands back
 *  control. Also drives the guided-tour auto-orbit. */
function Rig({ controls }: { controls: React.MutableRefObject<any> }) {
  const { camera } = useThree();
  const scene = useApp((s) => s.scene);
  const framing = useApp((s) => s.framing);
  const tour = useApp((s) => s.tour);

  const tr = useRef({
    p0: new THREE.Vector3(),
    t0: new THREE.Vector3(),
    p1: new THREE.Vector3(),
    t1: new THREE.Vector3(),
    start: 0,
    dur: 1.7,
    active: false,
  });

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const m = SCENE_META[scene].camera;
    const t = tr.current;
    t.p0.copy(camera.position);
    t.t0.copy(c.target);
    t.p1.set(...m.position);
    t.t1.set(...m.target);
    t.start = performance.now() / 1000;
    t.active = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framing, scene]);

  useFrame(() => {
    const c = controls.current;
    if (!c) return;
    const t = tr.current;
    if (t.active) {
      const k = smoothstep((performance.now() / 1000 - t.start) / t.dur);
      camera.position.lerpVectors(t.p0, t.p1, k);
      c.target.lerpVectors(t.t0, t.t1, k);
      if (k >= 1) t.active = false;
    }
    c.autoRotate = tour && !t.active;
    c.autoRotateSpeed = 0.42;
    c.update();
  });
  return null;
}

/** Advances the timeline while playing on time-based scenes. */
function TimePlayer() {
  useFrame((_, dt) => {
    const s = useApp.getState();
    if (!s.playing || !SCENE_META[s.scene].timeline) return;
    let t = s.t + dt / TIMELINE_PERIOD;
    if (t > 1) t = 0;
    useApp.setState({ t });
  });
  return null;
}

function SceneRouter() {
  const scene = useApp((s) => s.scene);
  switch (scene) {
    case 'yield':
      return <YieldSurface key="yield" />;
    case 'galaxy':
      return <RiskReturnGalaxy key="galaxy" />;
    case 'city':
      return <IndexCityscape key="city" />;
    case 'mountain':
      return <PriceMountains key="mountain" />;
    default:
      return null;
  }
}

function Lighting() {
  return (
    <>
      <ambientLight intensity={0.5} color="#9fb0e8" />
      <hemisphereLight intensity={0.35} color="#cdd6ff" groundColor="#05060c" />
      <directionalLight position={[10, 16, 8]} intensity={1.05} color="#eef2ff" />
      <pointLight position={[-16, 6, -10]} intensity={140} color={COLORS.violet} />
      <pointLight position={[16, 4, 12]} intensity={120} color={COLORS.cyan} />
    </>
  );
}

export default function Stage() {
  const controls = useRef<any>(null);
  const scene = useApp((s) => s.scene);
  const grounded = scene !== 'galaxy';

  const chroma = useMemo(() => new THREE.Vector2(0.0006, 0.0011), []);

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      camera={{ fov: 42, near: 0.1, far: 240, position: [18, 12, 20] }}
      onCreated={({ gl, scene: s }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        s.background = new THREE.Color(COLORS.bg);
        s.fog = new THREE.FogExp2(COLORS.bg, 0.02);
      }}
    >
      <Lighting />

      <Stars
        radius={120}
        depth={60}
        count={scene === 'galaxy' ? 4500 : 1600}
        factor={scene === 'galaxy' ? 4.5 : 3}
        saturation={0}
        fade
        speed={0.4}
      />

      {grounded && (
        <Grid
          position={[0, -0.02, 0]}
          args={[80, 80]}
          cellSize={1.4}
          cellThickness={0.6}
          cellColor="#1b2138"
          sectionSize={7}
          sectionThickness={1}
          sectionColor="#2b3a66"
          fadeDistance={62}
          fadeStrength={1.4}
          infiniteGrid
          followCamera={false}
        />
      )}

      <SceneRouter />

      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.05}
        enablePan={false}
        minDistance={6}
        maxDistance={70}
        maxPolarAngle={grounded ? Math.PI * 0.495 : Math.PI}
      />
      <Rig controls={controls} />
      <TimePlayer />

      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Bloom
          intensity={1.0}
          luminanceThreshold={0.18}
          luminanceSmoothing={0.25}
          mipmapBlur
          radius={0.75}
        />
        <ChromaticAberration
          offset={chroma}
          radialModulation={false}
          modulationOffset={0}
        />
        <Noise
          premultiply
          opacity={0.045}
          blendFunction={BlendFunction.OVERLAY}
        />
        <Vignette offset={0.3} darkness={0.96} eskil={false} />
      </EffectComposer>
    </Canvas>
  );
}

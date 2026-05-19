import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useApp } from '../store';
import { markets, dates } from '../lib/data';
import { regionColor } from '../lib/palette';
import { fmtMonth, lerp } from '../lib/math';
import type { MarketView } from '../lib/data';

const COLS = 5;
const SP = 3.3;
const MAXH = 9;

// Stable height scale across all markets and time.
const GMAX = Math.max(
  ...markets.flatMap((m) => m.rebased),
);

function layout(): { m: MarketView; x: number; z: number }[] {
  const heroM = markets.find((m) => m.hero)!;
  const rest = markets
    .filter((m) => !m.hero)
    .slice()
    .sort((a, b) =>
      a.region === b.region
        ? b.retTotal - a.retTotal
        : a.region.localeCompare(b.region),
    );
  const ordered: MarketView[] = [];
  // hero sits dead-centre of the front row
  const front = Math.floor(COLS / 2);
  for (let i = 0; i < front; i++) ordered.push(rest[i]);
  ordered.push(heroM);
  for (let i = front; i < rest.length; i++) ordered.push(rest[i]);

  const rows = Math.ceil(ordered.length / COLS);
  return ordered.map((m, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    return {
      m,
      x: (col - (COLS - 1) / 2) * SP,
      z: (row - (rows - 1) / 2) * SP,
    };
  });
}

function Tower({
  m,
  x,
  z,
}: {
  m: MarketView;
  x: number;
  z: number;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const cur = useRef(0);
  const select = useApp((s) => s.select);
  const color = m.hero ? '#ff3b3b' : regionColor(m.region);

  useFrame(() => {
    const { t, selected } = useApp.getState();
    const i = Math.round(t * (dates.length - 1));
    const target = Math.max(0.25, (m.rebased[i] / GMAX) * MAXH);
    cur.current = lerp(cur.current, target, 0.12);
    const h = cur.current;
    if (mesh.current) {
      mesh.current.scale.y = h;
      mesh.current.position.y = h / 2;
    }
    if (mat.current) {
      const on = selected === m.code || m.hero;
      mat.current.emissiveIntensity =
        0.45 + (h / MAXH) * 1.5 + (on ? 0.7 : 0);
    }
  });

  return (
    <group position={[x, 0, z]}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
        onClick={(e) => {
          e.stopPropagation();
          select(useApp.getState().selected === m.code ? null : m.code);
        }}
      >
        <boxGeometry args={[1.55, 1, 1.55]} />
        <meshStandardMaterial
          ref={mat}
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.3}
          metalness={0.45}
        />
      </mesh>
      {/* ground glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <Html position={[0, -0.0, 1.1]} center distanceFactor={28}>
        <div className={`tag ${m.hero ? 'hero' : ''}`}>{m.code}</div>
      </Html>
    </group>
  );
}

function DateReadout() {
  const ref = useRef<HTMLDivElement>(null);
  useFrame(() => {
    const { t } = useApp.getState();
    const i = Math.round(t * (dates.length - 1));
    if (ref.current) ref.current.textContent = fmtMonth(dates[i]);
  });
  return (
    <Html position={[0, 11, 0]} center distanceFactor={40}>
      <div ref={ref} className="tag axis" style={{ fontSize: 13 }} />
    </Html>
  );
}

export default function IndexCityscape() {
  const cells = useMemo(layout, []);
  return (
    <group>
      {cells.map(({ m, x, z }) => (
        <Tower key={m.code} m={m} x={x} z={z} />
      ))}
      <DateReadout />
    </group>
  );
}

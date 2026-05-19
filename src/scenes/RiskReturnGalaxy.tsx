import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Float, Html, Line } from '@react-three/drei';
import { useApp } from '../store';
import { markets, galaxyBounds, hero } from '../lib/data';
import { regionColor } from '../lib/palette';
import { pct } from '../lib/math';
import type { MarketView } from '../lib/data';

const RX = 10;

function place(m: MarketView): [number, number, number] {
  const nv = (m.volAnn - galaxyBounds.vol[0]) /
    (galaxyBounds.vol[1] - galaxyBounds.vol[0] || 1);
  const nr = (m.retAnn - galaxyBounds.ret[0]) /
    (galaxyBounds.ret[1] - galaxyBounds.ret[0] || 1);
  const nd = (m.maxDD - galaxyBounds.dd[0]) /
    (galaxyBounds.dd[1] - galaxyBounds.dd[0] || 1);
  return [
    (nv * 2 - 1) * RX,
    nr * 12 - 5,
    (1 - nd) * -11 + 3,
  ];
}

const maxTot = Math.max(...markets.map((m) => Math.abs(m.retTotal)));

function Orb({
  m,
  pos,
  onHover,
}: {
  m: MarketView;
  pos: [number, number, number];
  onHover: (c: string | null) => void;
}) {
  const selected = useApp((s) => s.selected);
  const select = useApp((s) => s.select);
  const color = m.hero ? '#ff3b3b' : regionColor(m.region);
  const r = (m.hero ? 0.85 : 0.5) + 1.25 * Math.sqrt(Math.abs(m.retTotal) / maxTot);
  const on = selected === m.code;
  const ring = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.5;
  });

  return (
    <Float speed={1.4} rotationIntensity={0} floatIntensity={0.5} position={pos}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(m.code);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          select(on ? null : m.code);
        }}
      >
        <sphereGeometry args={[r, 48, 48]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={on ? 2.4 : 1.5}
          roughness={0.25}
          metalness={0.3}
        />
      </mesh>
      <mesh scale={1.7}>
        <sphereGeometry args={[r, 24, 24]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={on ? 0.16 : 0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {(m.hero || on) && (
        <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * 1.9, 0.035, 10, 80]} />
          <meshBasicMaterial color={color} transparent opacity={0.8} />
        </mesh>
      )}
      <Html center distanceFactor={30} position={[0, r + 0.7, 0]}>
        <div className={`tag ${m.hero ? 'hero' : ''}`}>{m.name}</div>
      </Html>
    </Float>
  );
}

export default function RiskReturnGalaxy() {
  const group = useRef<THREE.Group>(null);
  const enter = useRef(0);
  const [hov, setHov] = useState<string | null>(null);
  const selected = useApp((s) => s.selected);

  const placed = useMemo(
    () => markets.map((m) => ({ m, pos: place(m) })),
    [],
  );
  const heroPos = useMemo(
    () => place(hero) as [number, number, number],
    [],
  );
  const cage = useMemo(
    () => new THREE.BoxGeometry(RX * 2 + 3, 14, 16).translate(0, 1, -1),
    [],
  );

  const focus =
    placed.find((p) => p.m.code === (hov ?? selected)) ?? null;

  useFrame((_, dt) => {
    if (!group.current) return;
    enter.current = Math.min(1, enter.current + dt * 1.1);
    const e = 1 - Math.pow(1 - enter.current, 3);
    group.current.scale.setScalar(0.2 + 0.8 * e);
    group.current.rotation.y += dt * 0.03;
  });

  return (
    <group ref={group}>
      {/* faint lines: every market measured against Switzerland */}
      {placed.map(({ m, pos }) =>
        m.hero ? null : (
          <Line
            key={m.code}
            points={[heroPos, pos]}
            color="#3df0ff"
            lineWidth={0.6}
            transparent
            opacity={0.07}
          />
        ),
      )}

      {placed.map(({ m, pos }) => (
        <Orb key={m.code} m={m} pos={pos} onHover={setHov} />
      ))}

      {focus && (
        <Html
          position={focus.pos}
          distanceFactor={24}
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="card">
            <div className="name">{focus.m.name}</div>
            <div className="row">
              <span>Ann. return</span>
              <span className={focus.m.retAnn >= 0 ? 'up' : 'dn'}>
                {pct(focus.m.retAnn)}
              </span>
            </div>
            <div className="row">
              <span>Volatility</span>
              <span>{pct(focus.m.volAnn)}</span>
            </div>
            <div className="row">
              <span>Max drawdown</span>
              <span className="dn">{pct(focus.m.maxDD)}</span>
            </div>
            <div className="row">
              <span>Total (20y)</span>
              <span className={focus.m.retTotal >= 0 ? 'up' : 'dn'}>
                {pct(focus.m.retTotal, 0)}
              </span>
            </div>
          </div>
        </Html>
      )}

      {/* axis legends */}
      <Html position={[0, 8.4, 3]} center distanceFactor={34}>
        <div className="tag axis">return ↑</div>
      </Html>
      <Html position={[RX + 2.4, -5, 3]} center distanceFactor={34}>
        <div className="tag axis">volatility →</div>
      </Html>
      <Html position={[0, -5.6, -10]} center distanceFactor={34}>
        <div className="tag axis">deeper drawdown ⤢</div>
      </Html>

      {/* faint reference cage */}
      <lineSegments>
        <edgesGeometry args={[cage]} />
        <lineBasicMaterial color="#27304f" transparent opacity={0.32} />
      </lineSegments>
    </group>
  );
}

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { useApp } from '../store';
import { markets, dates } from '../lib/data';
import { ramp } from '../lib/palette';

const HX = 15;
const HMAX = 7.5;
const DZ = 1.85;

const GMAX = Math.max(...markets.flatMap((m) => m.rebased));
const BG = new THREE.Color('#06070d');

export default function PriceMountains() {
  const group = useRef<THREE.Group>(null);
  const enter = useRef(0);
  const selected = useApp((s) => s.selected);
  const select = useApp((s) => s.select);

  const ridges = useMemo(() => {
    // tallest to the back, Switzerland pulled to the front
    const order = markets
      .slice()
      .sort((a, b) => Math.max(...a.rebased) - Math.max(...b.rebased));
    const heroIdx = order.findIndex((m) => m.hero);
    if (heroIdx >= 0) order.push(order.splice(heroIdx, 1)[0]);

    const n = order.length;
    return order.map((m, slot) => {
      const z = (slot - (n - 1) / 2) * DZ;
      const D = m.rebased.length;
      const xAt = (i: number) => (i / (D - 1)) * 2 * HX - HX;
      const yAt = (i: number) => (m.rebased[i] / GMAX) * HMAX;

      const crest: [number, number, number][] = [];
      const pos = new Float32Array(D * 2 * 3);
      const col = new Float32Array(D * 2 * 3);
      const tone = ramp(0.15 + 0.75 * (slot / (n - 1)));
      const c = m.hero ? new THREE.Color('#ff3b3b') : tone;
      for (let i = 0; i < D; i++) {
        const x = xAt(i);
        const y = yAt(i);
        crest.push([x, y + 0.03, z]);
        const a = i * 6;
        pos[a] = x; pos[a + 1] = y; pos[a + 2] = z;
        pos[a + 3] = x; pos[a + 4] = 0; pos[a + 5] = z;
        col[a] = c.r; col[a + 1] = c.g; col[a + 2] = c.b;
        col[a + 3] = BG.r; col[a + 4] = BG.g; col[a + 5] = BG.b;
      }
      const idx: number[] = [];
      for (let i = 0; i < D - 1; i++) {
        const t0 = i * 2, b0 = i * 2 + 1, t1 = (i + 1) * 2, b1 = (i + 1) * 2 + 1;
        idx.push(t0, b0, t1, b0, b1, t1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);

      return { m, z, crest, geom: g, color: `#${c.getHexString()}` };
    });
  }, []);

  useFrame((_, dt) => {
    if (!group.current) return;
    enter.current = Math.min(1, enter.current + dt * 0.9);
    const e = 1 - Math.pow(1 - enter.current, 3);
    group.current.scale.set(1, 0.04 + 0.96 * e, 1);
    group.current.position.y =
      Math.sin(performance.now() / 1400) * 0.12;
  });

  return (
    <group ref={group}>
      {ridges.map(({ m, crest, geom, color }) => {
        const on = selected === m.code || m.hero;
        return (
          <group key={m.code}>
            <mesh
              geometry={geom}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => (document.body.style.cursor = '')}
              onClick={(e) => {
                e.stopPropagation();
                select(selected === m.code ? null : m.code);
              }}
            >
              <meshBasicMaterial
                vertexColors
                transparent
                opacity={on ? 0.6 : 0.34}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <Line
              points={crest}
              color={color}
              lineWidth={m.hero ? 3 : on ? 2.2 : 1.3}
              transparent
              opacity={on ? 1 : 0.7}
            />
            <Html
              position={crest[crest.length - 1]}
              distanceFactor={30}
              zIndexRange={[3, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <div className={`tag ${m.hero ? 'hero' : ''}`}>
                {m.name}
                {on && (
                  <span className="v">
                    {' · '}
                    {m.rebased[m.rebased.length - 1] >= 100 ? '+' : ''}
                    {(m.rebased[m.rebased.length - 1] - 100).toFixed(0)}%
                  </span>
                )}
              </div>
            </Html>
          </group>
        );
      })}

      {/* time axis ticks */}
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const i = Math.round(f * (dates.length - 1));
        return (
          <Html
            key={f}
            position={[f * 2 * HX - HX, -0.4, (ridges.length / 2) * DZ + 1.3]}
            center
            distanceFactor={34}
          >
            <div className="tag axis">{dates[i].slice(0, 4)}</div>
          </Html>
        );
      })}
    </group>
  );
}

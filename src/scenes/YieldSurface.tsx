import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { useApp } from '../store';
import { yieldData, curveExtent } from '../lib/data';
import { ramp } from '../lib/palette';
import { sampleSpline, fmtMonth } from '../lib/math';

const HX = 14; // half-width  (time axis)
const HZ = 7.5; // half-depth  (maturity axis)
const ROWS = 60; // maturity resolution

export default function YieldSurface() {
  const curveKey = useApp((s) => s.curve);
  const curve = yieldData.curves[curveKey];
  const group = useRef<THREE.Group>(null);
  const enter = useRef(0);

  const { geom, contours, gmin, gmax, yScale } = useMemo(() => {
    const D = curve.dates.length;
    const [lo, hi] = curveExtent(curveKey);
    const yS = 5.6 / Math.max(0.5, hi - lo);

    const xAt = (i: number) => (i / (D - 1)) * 2 * HX - HX;
    const zAt = (u: number) => u * 2 * HZ - HZ;
    const yAt = (v: number) => v * yS;

    const pos = new Float32Array(D * ROWS * 3);
    const col = new Float32Array(D * ROWS * 3);
    const c = new THREE.Color();
    for (let i = 0; i < D; i++) {
      const row = curve.surface[i];
      for (let j = 0; j < ROWS; j++) {
        const u = j / (ROWS - 1);
        const v = sampleSpline(row, u);
        const k = (i * ROWS + j) * 3;
        pos[k] = xAt(i);
        pos[k + 1] = yAt(v);
        pos[k + 2] = zAt(u);
        ramp((v - lo) / (hi - lo || 1), c);
        col[k] = c.r;
        col[k + 1] = c.g;
        col[k + 2] = c.b;
      }
    }
    const idx: number[] = [];
    for (let i = 0; i < D - 1; i++)
      for (let j = 0; j < ROWS - 1; j++) {
        const a = i * ROWS + j;
        idx.push(a, a + 1, a + ROWS, a + 1, a + ROWS + 1, a + ROWS);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();

    // a few maturity-curve ribbons drawn across the surface
    const picks = [0, 0.25, 0.5, 0.75, 1].map((f) =>
      Math.round(f * (D - 1)),
    );
    const cl = picks.map((di) => {
      const p: [number, number, number][] = [];
      for (let j = 0; j < ROWS; j++) {
        const u = j / (ROWS - 1);
        p.push([xAt(di), yAt(sampleSpline(curve.surface[di], u)) + 0.02, zAt(u)]);
      }
      return { di, pts: p };
    });

    return { geom: g, contours: cl, gmin: lo, gmax: hi, yScale: yS };
  }, [curve, curveKey]);

  useFrame((_, dt) => {
    if (!group.current) return;
    enter.current = Math.min(1, enter.current + dt * 1.4);
    const e = 1 - Math.pow(1 - enter.current, 3);
    group.current.scale.y = 0.03 + 0.97 * e;
    group.current.position.y = (1 - e) * -1;
  });

  const matLabels = curve.maturityLabels;

  return (
    <group ref={group}>
      {/* translucent 0% reference plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[HX * 2 + 4, HZ * 2 + 3]} />
        <meshBasicMaterial
          color="#0c1230"
          transparent
          opacity={0.16}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <mesh geometry={geom}>
        <meshStandardMaterial
          vertexColors
          roughness={0.34}
          metalness={0.18}
          emissive="#0a1130"
          emissiveIntensity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh geometry={geom}>
        <meshBasicMaterial
          vertexColors
          wireframe
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {contours.map(({ di, pts }, n) => {
        const last = n === contours.length - 1;
        return (
          <group key={n}>
            <Line
              points={pts}
              color={last ? '#ff3b3b' : '#bfe9ff'}
              lineWidth={last ? 2.4 : 1.1}
              transparent
              opacity={last ? 1 : 0.5}
            />
            <Html
              position={pts[pts.length - 1]}
              center
              distanceFactor={26}
              zIndexRange={[2, 0]}
            >
              <div className={`tag axis ${last ? 'hero' : ''}`}>
                {fmtMonth(curve.dates[di])}
              </div>
            </Html>
          </group>
        );
      })}

      {/* maturity ticks along the front edge */}
      {matLabels.map((lbl, m) => {
        const u = m / (matLabels.length - 1);
        return (
          <Html
            key={lbl}
            position={[-HX - 1.4, 0.1, u * 2 * HZ - HZ]}
            center
            distanceFactor={26}
          >
            <div className="tag axis">{lbl}</div>
          </Html>
        );
      })}

      {/* yield axis ticks */}
      {[0, 2, 4].map((y) =>
        y >= gmin - 0.5 && y <= gmax + 0.5 ? (
          <Html
            key={y}
            position={[HX + 1.2, y * yScale, -HZ]}
            center
            distanceFactor={26}
          >
            <div className="tag axis">{y}%</div>
          </Html>
        ) : null,
      )}
    </group>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

// Suppress R3F's internal THREE.Clock deprecation warning on Three r187+ (our own code uses delta accumulation)
if (typeof window !== "undefined") {
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].includes("THREE.Clock: This module has been deprecated")) return;
    origWarn.apply(console, args);
  };
}

type MotionState = {
  hovering: boolean;
  hoverBlend: number;
  dragging: boolean;
  pointerX: number;
  pointerY: number;
  angVelX: number;
  angVelY: number;
  angVelZ: number;
  targetQuat: THREE.Quaternion;
  currentQuat: THREE.Quaternion;
};

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const TMP_QUAT = new THREE.Quaternion();
const TILT_QUAT = new THREE.Quaternion();
const FINAL_QUAT = new THREE.Quaternion();
const TMP_EULER = new THREE.Euler(0, 0, 0, "YXZ");

/**
 * Slim, precision-machined architectural band ring with clean chamfered bevels.
 */
function createSleekRing(outerR: number, innerR: number, depth: number, bevel = 0.018, arc = Math.PI * 2) {
  const shape = new THREE.Shape();
  if (arc >= Math.PI * 2 - 0.001) {
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    shape.absarc(0, 0, outerR, 0, arc, false);
    shape.absarc(0, 0, innerR, arc, 0, true);
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 64,
  });
  geom.center();
  return geom;
}

function ObsidianSculpture({
  motion,
  onHoverChange,
}: {
  motion: React.MutableRefObject<MotionState>;
  onHoverChange: (hovered: boolean) => void;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const outerRing = useRef<THREE.Group>(null);
  const midRing = useRef<THREE.Group>(null);
  const innerRing = useRef<THREE.Group>(null);
  const crystalCore = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  // Sculptural, well-proportioned slim rings (max radius ~1.48) so the full assembly
  // always stays well inside the camera frustum with generous margin and zero edge clipping.
  const geometries = useMemo(() => {
    return {
      outerBand: createSleekRing(1.42, 1.30, 0.11, 0.018),
      twinBand: createSleekRing(1.38, 1.31, 0.045, 0.01),
      midBand: createSleekRing(1.18, 1.07, 0.095, 0.016),
      arcWingA: createSleekRing(1.50, 1.43, 0.055, 0.012, Math.PI * 0.36),
      arcWingB: createSleekRing(1.48, 1.41, 0.05, 0.011, Math.PI * 0.28),
      innerBand: createSleekRing(0.84, 0.75, 0.075, 0.013),
    };
  }, []);

  // Refined dark graphite, brushed titanium, and champagne-gold metallic finishes
  // with smooth specular roll-off (no harsh white blowout or flat pitch-black voids).
  const materials = useMemo(() => {
    const obsidianGraphite = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f2735"),
      metalness: 0.9,
      roughness: 0.26,
      envMapIntensity: 1.35,
    });
    const brushedTitanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2f3b4d"),
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 1.25,
    });
    const darkCrystal = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#151c27"),
      metalness: 0.94,
      roughness: 0.14,
      envMapIntensity: 1.65,
    });
    const silverTrim = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd6e0"),
      metalness: 0.96,
      roughness: 0.18,
      envMapIntensity: 1.4,
    });
    const champagneGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c6a875"),
      metalness: 0.94,
      roughness: 0.2,
      envMapIntensity: 1.5,
    });
    return { obsidianGraphite, brushedTitanium, darkCrystal, silverTrim, champagneGold };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.033);
    elapsedRef.current += dt;
    const m = motion.current;
    const root = rootRef.current;
    if (!root) return;

    // Smoothly blend hover tilt in/out so entering or leaving never snaps
    const targetBlend = m.hovering ? 1 : 0;
    m.hoverBlend = THREE.MathUtils.lerp(m.hoverBlend, targetBlend, 1 - Math.exp(-5.5 * dt));

    // Apply weighted angular momentum (scroll wheel & drag inertia) via quaternions
    const speedSq = m.angVelX * m.angVelX + m.angVelY * m.angVelY + m.angVelZ * m.angVelZ;
    if (speedSq > 1e-7) {
      if (Math.abs(m.angVelX) > 1e-5) {
        TMP_QUAT.setFromAxisAngle(AXIS_X, m.angVelX * dt);
        m.targetQuat.premultiply(TMP_QUAT);
      }
      if (Math.abs(m.angVelY) > 1e-5) {
        TMP_QUAT.setFromAxisAngle(AXIS_Y, m.angVelY * dt);
        m.targetQuat.premultiply(TMP_QUAT);
      }
      if (Math.abs(m.angVelZ) > 1e-5) {
        TMP_QUAT.setFromAxisAngle(AXIS_Z, m.angVelZ * dt);
        m.targetQuat.premultiply(TMP_QUAT);
      }
      m.targetQuat.normalize();

      const decay = Math.exp(-2.6 * dt);
      m.angVelX *= decay;
      m.angVelY *= decay;
      m.angVelZ *= decay;
    }

    // Calm, continuous luxury orbital drift when idle
    if (!m.dragging) {
      TMP_QUAT.setFromAxisAngle(AXIS_Y, 0.12 * dt);
      m.targetQuat.premultiply(TMP_QUAT);
      m.targetQuat.normalize();
    }

    // Smooth cursor-following tilt scaled by hoverBlend
    const tiltX = -m.pointerY * 0.24 * m.hoverBlend;
    const tiltY = m.pointerX * 0.30 * m.hoverBlend;
    TMP_EULER.set(tiltX, tiltY, 0, "YXZ");
    TILT_QUAT.setFromEuler(TMP_EULER);
    FINAL_QUAT.copy(TILT_QUAT).multiply(m.targetQuat);

    const alpha = 1 - Math.exp(-7.5 * dt);
    m.currentQuat.slerp(FINAL_QUAT, alpha);
    root.quaternion.copy(m.currentQuat);

    // Subtle floating breath + serene counter-rotating rings
    const t = elapsedRef.current;
    root.position.y = Math.sin(t * 0.65) * 0.055;

    if (outerRing.current) outerRing.current.rotation.z = t * 0.06;
    if (midRing.current) midRing.current.rotation.x = -t * 0.095;
    if (innerRing.current) innerRing.current.rotation.y = t * 0.14;
    if (crystalCore.current) {
      crystalCore.current.rotation.y = -t * 0.18;
      crystalCore.current.rotation.x = Math.sin(t * 0.45) * 0.14;
    }
  });

  return (
    <group>
      {/* Invisible bounding sphere for exact object-only hover detection (never triggers outside the sculpture) */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          motion.current.hovering = true;
          onHoverChange(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          if (!motion.current.dragging) {
            motion.current.hovering = false;
            onHoverChange(false);
          }
        }}
      >
        <sphereGeometry args={[1.56, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={rootRef}>
        {/* Primary outer precision gyro ring */}
        <group ref={outerRing} rotation={[0.48, 0.36, -0.28]}>
          <mesh geometry={geometries.outerBand} material={materials.obsidianGraphite} />
          <mesh geometry={geometries.twinBand} material={materials.brushedTitanium} position={[0, 0, 0.105]} />
          <mesh material={materials.silverTrim} position={[0, 0, 0.068]}>
            <torusGeometry args={[1.36, 0.006, 12, 84]} />
          </mesh>
          <mesh material={materials.champagneGold} position={[0, 0, -0.068]}>
            <torusGeometry args={[1.36, 0.006, 12, 84]} />
          </mesh>
          {/* Precision architectural clasp */}
          <group position={[1.36, 0, 0.02]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={materials.brushedTitanium}>
              <boxGeometry args={[0.24, 0.15, 0.18]} />
            </mesh>
            <mesh material={materials.champagneGold} position={[0, 0, 0.095]}>
              <boxGeometry args={[0.16, 0.02, 0.012]} />
            </mesh>
          </group>
          {/* Floating slim wing arcs */}
          <mesh geometry={geometries.arcWingA} material={materials.brushedTitanium} rotation={[0, 0, 2.25]} position={[0, 0, -0.04]} />
          <mesh geometry={geometries.arcWingB} material={materials.obsidianGraphite} rotation={[0, 0, -0.75]} position={[0, 0, 0.05]} />
        </group>

        {/* Secondary interlocking oblique ring */}
        <group ref={midRing} rotation={[-0.74, 0.82, 0.38]}>
          <mesh geometry={geometries.midBand} material={materials.obsidianGraphite} />
          <mesh material={materials.champagneGold} position={[0, 0, 0.058]}>
            <torusGeometry args={[1.125, 0.007, 12, 84]} />
          </mesh>
          <mesh material={materials.silverTrim} position={[0, 0, -0.058]}>
            <torusGeometry args={[1.125, 0.005, 12, 84]} />
          </mesh>
        </group>

        {/* Inner gimbal ring */}
        <group ref={innerRing} rotation={[1.04, -0.48, 0.72]}>
          <mesh geometry={geometries.innerBand} material={materials.brushedTitanium} />
          <mesh material={materials.champagneGold}>
            <torusGeometry args={[0.795, 0.006, 12, 64]} />
          </mesh>
        </group>

        {/* Prominent, razor-faceted dark obsidian crystal core */}
        <group ref={crystalCore}>
          <mesh material={materials.darkCrystal} rotation={[0.35, 0.55, 0.15]}>
            <octahedronGeometry args={[0.52, 0]} />
          </mesh>
          <mesh material={materials.champagneGold} rotation={[Math.PI / 2, 0.25, 0]}>
            <torusGeometry args={[0.62, 0.009, 12, 64]} />
          </mesh>
          <mesh material={materials.obsidianGraphite} position={[-0.36, 0.38, 0.28]} rotation={[0.4, 0.3, 0.2]}>
            <icosahedronGeometry args={[0.20, 0]} />
          </mesh>
          <mesh material={materials.obsidianGraphite} position={[0.34, -0.34, -0.22]} rotation={[-0.3, 0.4, 0.5]}>
            <octahedronGeometry args={[0.18, 0]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function ObsidianCoreCanvas({ hint }: { hint: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const motion = useRef<MotionState>({
    hovering: false,
    hoverBlend: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
    angVelX: 0,
    angVelY: 0,
    angVelZ: 0,
    targetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, -0.32, 0)),
    currentQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, -0.32, 0)),
  });

  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  // Intercept wheel ONLY when the cursor is directly over the 3D sculpture itself.
  // Anywhere outside the sculpture (even inside the canvas padding), normal page scroll works untouched.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!motion.current.hovering) return;
      e.preventDefault();
      e.stopPropagation();

      const dy = Math.max(-120, Math.min(120, e.deltaY));
      const dx = Math.max(-120, Math.min(120, e.deltaX));
      motion.current.angVelX = Math.max(-3.8, Math.min(3.8, motion.current.angVelX + dy * 0.0085));
      motion.current.angVelY = Math.max(-3.8, Math.min(3.8, motion.current.angVelY + dx * 0.0085 + dy * 0.0035));
      motion.current.angVelZ = Math.max(-2.0, Math.min(2.0, motion.current.angVelZ + dy * 0.002));
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerLeave = () => {
    motion.current.hovering = false;
    motion.current.dragging = false;
    lastPointer.current = null;
    setHovered(false);
    setDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motion.current.hovering) return;
    motion.current.dragging = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    motion.current.dragging = false;
    lastPointer.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    motion.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    motion.current.pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    if (motion.current.dragging && lastPointer.current) {
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      TMP_QUAT.setFromAxisAngle(AXIS_Y, dx * 0.007);
      motion.current.targetQuat.premultiply(TMP_QUAT);
      TMP_QUAT.setFromAxisAngle(AXIS_X, dy * 0.007);
      motion.current.targetQuat.premultiply(TMP_QUAT);
      motion.current.targetQuat.normalize();
      motion.current.angVelY = Math.max(-3.5, Math.min(3.5, dx * 0.025));
      motion.current.angVelX = Math.max(-3.5, Math.min(3.5, dy * 0.025));
      lastPointer.current = { x: e.clientX, y: e.clientY };
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Soft ambient studio glow — no hard box or circular boundary */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full blur-3xl transition-opacity duration-700"
        style={{
          opacity: hovered ? 0.65 : 0.42,
          background:
            "radial-gradient(circle at 50% 48%, rgba(198,168,117,0.14) 0%, rgba(120,140,155,0.12) 38%, transparent 72%)",
        }}
      />

      {/* Spacious unclipped canvas container (no rounded-full clipping, camera pulled back so 0% edge cuts) */}
      <div
        ref={containerRef}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerMove={handlePointerMove}
        role="img"
        aria-label="Interactive 3D obsidian gyroscopic core. Move cursor or drag to rotate, scroll while hovering to spin."
        className={`relative w-full max-w-[580px] aspect-square select-none ${
          dragging ? "cursor-grabbing" : hovered ? "cursor-grab" : "cursor-default"
        }`}
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 6.4], fov: 37 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
        >
          <ambientLight intensity={0.35} />
          <directionalLight position={[5, 6, 6]} intensity={1.8} color="#eef2f7" />
          <directionalLight position={[-6, -3, 4]} intensity={0.95} color="#788c9b" />
          <pointLight position={[0.6, 0.5, 2.2]} intensity={1.4} distance={7} color="#c6a875" />

          {/* Soft, balanced architectural studio lightformers (pre-baked once) */}
          <Environment resolution={64} frames={1}>
            <Lightformer form="rect" intensity={2.6} position={[0, 6, 4]} rotation={[Math.PI / 3, 0, 0]} scale={[10, 2.5, 1]} color="#f1f5f9" />
            <Lightformer form="rect" intensity={2.0} position={[-6, 2, 3]} rotation={[0, Math.PI / 2.5, 0]} scale={[8, 2.0, 1]} color="#cbd5e1" />
            <Lightformer form="rect" intensity={2.2} position={[6, -2, 3]} rotation={[0, -Math.PI / 2.5, 0]} scale={[7, 2.2, 1]} color="#c6a875" />
            <Lightformer form="ring" intensity={1.5} position={[0, -6, -2]} rotation={[-Math.PI / 2, 0, 0]} scale={7} color="#788c9b" />
            <Lightformer form="rect" intensity={1.6} position={[0, 1, -7]} scale={[12, 4, 1]} color="#e8e9ec" />
          </Environment>

          <ObsidianSculpture motion={motion} onHoverChange={setHovered} />
        </Canvas>
      </div>

      {/* Minimal interaction cue */}
      <div
        className={`-mt-2 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] tracking-wide border transition-colors duration-300 ${
          hovered
            ? "border-gold/40 bg-gold/10 text-gold"
            : "border-white/[0.08] bg-midnight/40 text-steel"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full transition-colors ${hovered ? "bg-gold" : "bg-steel/60"}`} />
        <span>{hovered ? "Scroll to roll · Drag to rotate freely" : hint}</span>
      </div>
    </div>
  );
}

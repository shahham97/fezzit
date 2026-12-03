"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

type MotionState = {
  hovering: boolean;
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
 * Precision-machined architectural band ring with smooth chamfered bevels.
 * Balanced segment count (48 curve, 3 bevel) gives razor-sharp silhouettes at locked 60–120 FPS.
 */
function createMachinedRing(outerR: number, innerR: number, depth: number, bevel = 0.026, arc = Math.PI * 2) {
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
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 48,
  });
  geom.center();
  return geom;
}

function ObsidianSculpture({ motion }: { motion: React.MutableRefObject<MotionState> }) {
  const rootRef = useRef<THREE.Group>(null);
  const outerRing = useRef<THREE.Group>(null);
  const midRing = useRef<THREE.Group>(null);
  const innerRing = useRef<THREE.Group>(null);
  const crystalCore = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    return {
      outerBand: createMachinedRing(1.74, 1.50, 0.18, 0.03),
      twinBand: createMachinedRing(1.68, 1.54, 0.075, 0.016),
      midBand: createMachinedRing(1.44, 1.24, 0.15, 0.025),
      arcWingA: createMachinedRing(1.88, 1.70, 0.10, 0.02, Math.PI * 0.42),
      arcWingB: createMachinedRing(1.84, 1.68, 0.09, 0.018, Math.PI * 0.34),
      innerBand: createMachinedRing(0.95, 0.78, 0.11, 0.02),
      hubBand: createMachinedRing(0.56, 0.45, 0.08, 0.014),
    };
  }, []);

  // Fast, single-pass PBR metallic materials — ultra-crisp specular highlights without multi-pass GPU stall
  const materials = useMemo(() => {
    const obsidianMetal = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#10151e"),
      metalness: 0.96,
      roughness: 0.18,
      envMapIntensity: 1.9,
    });
    const satinTitanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1c2533"),
      metalness: 0.92,
      roughness: 0.26,
      envMapIntensity: 1.65,
    });
    const mirrorObsidian = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0b0f17"),
      metalness: 0.98,
      roughness: 0.07,
      envMapIntensity: 2.35,
    });
    const silverEdge = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e2e6ed"),
      metalness: 1,
      roughness: 0.1,
      envMapIntensity: 2.0,
    });
    const champagneGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c6a875"),
      metalness: 0.96,
      roughness: 0.16,
      envMapIntensity: 1.9,
    });
    return { obsidianMetal, satinTitanium, mirrorObsidian, silverEdge, champagneGold };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.033); // clamp spikes so motion stays silky
    const m = motion.current;
    const root = rootRef.current;
    if (!root) return;

    // Apply world-space angular velocity (from scroll wheel or drag momentum) via quaternions (zero gimbal lock)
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

      const decay = Math.exp(-3.1 * dt);
      m.angVelX *= decay;
      m.angVelY *= decay;
      m.angVelZ *= decay;
    }

    // Gentle idle orbital rotation when not actively dragging
    if (!m.dragging) {
      TMP_QUAT.setFromAxisAngle(AXIS_Y, 0.14 * dt);
      m.targetQuat.premultiply(TMP_QUAT);
      m.targetQuat.normalize();
    }

    // Subtle cursor-following tilt when hovering directly over the object
    const tiltX = m.hovering ? -m.pointerY * 0.28 : 0;
    const tiltY = m.hovering ? m.pointerX * 0.34 : 0;
    TMP_EULER.set(tiltX, tiltY, 0, "YXZ");
    TILT_QUAT.setFromEuler(TMP_EULER);
    FINAL_QUAT.copy(TILT_QUAT).multiply(m.targetQuat);

    // Frame-rate independent spherical interpolation
    const alpha = 1 - Math.exp(-8.5 * dt);
    m.currentQuat.slerp(FINAL_QUAT, alpha);
    root.quaternion.copy(m.currentQuat);

    // Calm floating breath + harmonious counter-rotating inner rings
    const t = state.clock.elapsedTime;
    root.position.y = Math.sin(t * 0.75) * 0.06;

    if (outerRing.current) outerRing.current.rotation.z = t * 0.08;
    if (midRing.current) midRing.current.rotation.x = -t * 0.12;
    if (innerRing.current) innerRing.current.rotation.y = t * 0.17;
    if (crystalCore.current) {
      crystalCore.current.rotation.y = -t * 0.2;
      crystalCore.current.rotation.x = Math.sin(t * 0.5) * 0.16;
    }
  });

  return (
    <group ref={rootRef} scale={1.06}>
      {/* Primary architectural double-band ring */}
      <group ref={outerRing} rotation={[0.52, 0.38, -0.32]}>
        <mesh geometry={geometries.outerBand} material={materials.obsidianMetal} />
        <mesh geometry={geometries.twinBand} material={materials.satinTitanium} position={[0, 0, 0.17]} />
        <mesh material={materials.silverEdge} position={[0, 0, 0.11]}>
          <torusGeometry args={[1.62, 0.009, 12, 72]} />
        </mesh>
        <mesh material={materials.champagneGold} position={[0, 0, -0.11]}>
          <torusGeometry args={[1.62, 0.009, 12, 72]} />
        </mesh>
        {/* Machined clasp accent */}
        <group position={[1.62, 0, 0.04]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={materials.satinTitanium}>
            <boxGeometry args={[0.34, 0.22, 0.28]} />
          </mesh>
          <mesh material={materials.champagneGold} position={[0, 0, 0.146]}>
            <boxGeometry args={[0.24, 0.026, 0.014]} />
          </mesh>
        </group>
        {/* Sculpted outer wing arcs */}
        <mesh geometry={geometries.arcWingA} material={materials.satinTitanium} rotation={[0, 0, 2.3]} position={[0, 0, -0.07]} />
        <mesh geometry={geometries.arcWingB} material={materials.obsidianMetal} rotation={[0, 0, -0.7]} position={[0, 0, 0.09]} />
      </group>

      {/* Secondary interlocking oblique band */}
      <group ref={midRing} rotation={[-0.78, 0.85, 0.42]}>
        <mesh geometry={geometries.midBand} material={materials.obsidianMetal} />
        <mesh material={materials.champagneGold} position={[0, 0, 0.09]}>
          <torusGeometry args={[1.34, 0.01, 12, 72]} />
        </mesh>
        <mesh material={materials.silverEdge} position={[0, 0, -0.09]}>
          <torusGeometry args={[1.34, 0.007, 12, 72]} />
        </mesh>
      </group>

      {/* Inner precision gimbal */}
      <group ref={innerRing} rotation={[1.08, -0.52, 0.78]}>
        <mesh geometry={geometries.innerBand} material={materials.satinTitanium} />
        <mesh geometry={geometries.hubBand} material={materials.obsidianMetal} rotation={[Math.PI / 2, 0, 0]} />
        <mesh material={materials.silverEdge}>
          <torusGeometry args={[0.86, 0.008, 12, 64]} />
        </mesh>
      </group>

      {/* Polished dark-mirror obsidian crystal core */}
      <group ref={crystalCore}>
        <mesh material={materials.mirrorObsidian} position={[-0.45, 0.55, 0.45]} rotation={[0.42, 0.62, 0.18]}>
          <octahedronGeometry args={[0.56, 0]} />
        </mesh>
        <mesh material={materials.mirrorObsidian} position={[0.44, -0.46, -0.26]} rotation={[-0.35, 0.25, 0.52]}>
          <icosahedronGeometry args={[0.45, 0]} />
        </mesh>
        <mesh material={materials.obsidianMetal}>
          <dodecahedronGeometry args={[0.34, 0]} />
        </mesh>
        <mesh material={materials.champagneGold} rotation={[Math.PI / 2, 0.2, 0]}>
          <torusGeometry args={[0.43, 0.012, 12, 48]} />
        </mesh>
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
    dragging: false,
    pointerX: 0,
    pointerY: 0,
    angVelX: 0,
    angVelY: 0,
    angVelZ: 0,
    targetQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, -0.28, 0)),
    currentQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, -0.28, 0)),
  });

  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  // Roll on mouse scroll ONLY when cursor is pointed directly over the object.
  // Outside the object, scroll behaves as normal page scroll.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!motion.current.hovering) return;
      e.preventDefault();
      e.stopPropagation();

      const dy = Math.max(-120, Math.min(120, e.deltaY));
      const dx = Math.max(-120, Math.min(120, e.deltaX));
      motion.current.angVelX += dy * 0.022;
      motion.current.angVelY += dx * 0.022 + dy * 0.008;
      motion.current.angVelZ += dy * 0.005;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerEnter = () => {
    motion.current.hovering = true;
    setHovered(true);
  };

  const handlePointerLeave = () => {
    motion.current.hovering = false;
    motion.current.dragging = false;
    lastPointer.current = null;
    setHovered(false);
    setDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
      TMP_QUAT.setFromAxisAngle(AXIS_Y, dx * 0.0085);
      motion.current.targetQuat.premultiply(TMP_QUAT);
      TMP_QUAT.setFromAxisAngle(AXIS_X, dy * 0.0085);
      motion.current.targetQuat.premultiply(TMP_QUAT);
      motion.current.targetQuat.normalize();
      motion.current.angVelY = dx * 0.032;
      motion.current.angVelX = dy * 0.032;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Soft cinematic studio halo behind the sculpture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 rounded-full blur-3xl transition-opacity duration-700"
        style={{
          opacity: hovered ? 0.72 : 0.48,
          background:
            "radial-gradient(circle at 42% 38%, rgba(232,233,236,0.14) 0%, rgba(198,168,117,0.16) 35%, rgba(21,28,38,0.22) 62%, transparent 78%)",
        }}
      />

      {/* Seamless borderless interactive hit-zone closely wrapping the object */}
      <div
        ref={containerRef}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerMove={handlePointerMove}
        role="img"
        aria-label="Interactive 3D obsidian gyroscopic core. Move cursor or drag to rotate, scroll while hovering to spin."
        className={`relative w-[320px] h-[320px] sm:w-[430px] sm:h-[430px] lg:w-[500px] lg:h-[500px] rounded-full select-none touch-none ${
          dragging ? "cursor-grabbing" : hovered ? "cursor-grab" : "cursor-default"
        }`}
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 5.4], fov: 36 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.32,
          }}
        >
          <ambientLight intensity={0.22} />
          <directionalLight position={[5, 7, 5]} intensity={2.4} color="#f8fafc" />
          <directionalLight position={[-6, -2, 3]} intensity={1.0} color="#8ba1b5" />
          <pointLight position={[0.4, 0.2, 1.8]} intensity={1.6} distance={6} color="#c6a875" />

          {/* Pre-baked once (frames={1}) at 64px for instant GPU rendering + crisp studio reflections */}
          <Environment resolution={64} frames={1}>
            <Lightformer form="rect" intensity={5.0} position={[0, 5, 3]} rotation={[Math.PI / 3, 0, 0]} scale={[8, 0.9, 1]} color="#ffffff" />
            <Lightformer form="rect" intensity={3.5} position={[-5, 2, 2]} rotation={[0, Math.PI / 2.5, 0]} scale={[6, 0.7, 1]} color="#dbe4f0" />
            <Lightformer form="rect" intensity={3.2} position={[5, -2, 2]} rotation={[0, -Math.PI / 2.5, 0]} scale={[5, 0.8, 1]} color="#c6a875" />
            <Lightformer form="ring" intensity={2.5} position={[0, -5, -2]} rotation={[-Math.PI / 2, 0, 0]} scale={5} color="#788c9b" />
            <Lightformer form="rect" intensity={2.8} position={[0, 1, -6]} scale={[10, 2, 1]} color="#e8e9ec" />
          </Environment>

          <ObsidianSculpture motion={motion} />
        </Canvas>
      </div>

      {/* Minimal interaction cue */}
      <div
        className={`mt-2 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] tracking-wide border transition-colors duration-300 ${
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

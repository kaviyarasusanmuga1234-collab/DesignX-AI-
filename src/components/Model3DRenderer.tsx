import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DesignElement } from '../types/design';

interface Model3DRendererProps {
  element: DesignElement;
  isPreview?: boolean;
}

export const Model3DRenderer: React.FC<Model3DRendererProps> = ({ element, isPreview = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rotOffsetRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });
  const [webglError, setWebglError] = useState(false);

  const p = element.props;
  const shape = p.model3dShape || 'torus-knot';
  const color = p.model3dColor || '#8B5CF6';
  const emissive = p.model3dEmissive || '#22D3EE';
  const metalness = p.model3dMetalness ?? 0.65;
  const roughness = p.model3dRoughness ?? 0.22;
  const wireframe = Boolean(p.model3dWireframe);
  const autoRotate = p.model3dAutoRotate !== false;
  const speed = p.model3dSpeed ?? 1;
  const lightPreset = p.model3dLightPreset || 'neon';
  const baseRotX = ((p.model3dRotX ?? 12) * Math.PI) / 180;
  const baseRotY = ((p.model3dRotY ?? 24) * Math.PI) / 180;
  const baseRotZ = ((p.model3dRotZ ?? 0) * Math.PI) / 180;
  const modelScale = p.model3dScale ?? 1;

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const w = Math.max(80, Math.round(element.width));
    const h = Math.max(80, Math.round(element.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 0, 4.4);

    // Lighting presets
    const ambient = new THREE.AmbientLight(0xffffff, lightPreset === 'studio' ? 0.9 : 0.45);
    scene.add(ambient);

    const keyColor =
      lightPreset === 'sunset' ? 0xff9a56 : lightPreset === 'neon' ? 0x22d3ee : 0xffffff;
    const fillColor =
      lightPreset === 'sunset' ? 0xff4d79 : lightPreset === 'rim' ? 0x8b5cf6 : 0xa855f7;

    const keyLight = new THREE.DirectionalLight(keyColor, lightPreset === 'studio' ? 1.5 : 2.1);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(fillColor, lightPreset === 'rim' ? 2.4 : 1.5);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      emissive: new THREE.Color(emissive),
      emissiveIntensity: lightPreset === 'neon' ? 0.28 : 0.12,
      metalness,
      roughness,
      wireframe,
    });

    const group = new THREE.Group();
    if (shape === 'cube') {
      group.add(new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.65, 2, 2, 2), mat));
    } else if (shape === 'sphere') {
      group.add(new THREE.Mesh(new THREE.SphereGeometry(1.18, 40, 32), mat));
    } else if (shape === 'pyramid') {
      group.add(new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.0, 4), mat));
    } else if (shape === 'cylinder') {
      group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.85, 36), mat));
    } else if (shape === 'ring') {
      group.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.34, 24, 64), mat));
    } else if (shape === 'icosahedron') {
      group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.22, 0), mat));
    } else if (shape === 'laptop') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.55), mat);
      base.position.set(0, -0.58, 0.2);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 1.38, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x0b1020,
          emissive: new THREE.Color(emissive),
          emissiveIntensity: 0.42,
          metalness: 0.7,
          roughness: 0.2,
          wireframe,
        })
      );
      screen.position.set(0, 0.08, -0.58);
      screen.rotation.x = -0.18;
      group.add(base, screen);
    } else if (shape === 'phone') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.14), mat);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 2.08, 0.02),
        new THREE.MeshStandardMaterial({
          color: 0x090d1a,
          emissive: new THREE.Color(emissive),
          emissiveIntensity: 0.45,
          metalness: 0.85,
          roughness: 0.12,
          wireframe,
        })
      );
      glass.position.z = 0.08;
      group.add(body, glass);
    } else {
      group.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.86, 0.27, 110, 18), mat));
    }

    group.scale.setScalar(modelScale);
    scene.add(group);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (autoRotate && !dragRef.current.active) {
        group.rotation.y = baseRotY + rotOffsetRef.current.y + t * 0.65 * speed;
        group.rotation.x = baseRotX + rotOffsetRef.current.x + Math.sin(t * 0.5 * speed) * 0.16;
      } else {
        group.rotation.y = baseRotY + rotOffsetRef.current.y;
        group.rotation.x = baseRotX + rotOffsetRef.current.x;
      }
      group.rotation.z = baseRotZ;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [
    element.width,
    element.height,
    shape,
    color,
    emissive,
    metalness,
    roughness,
    wireframe,
    autoRotate,
    speed,
    lightPreset,
    baseRotX,
    baseRotY,
    baseRotZ,
    modelScale,
  ]);

  if (webglError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-violet-900/40 to-cyan-900/40 border border-cyan-400/30 text-cyan-200 text-xs p-3 text-center">
        <div className="font-bold">3D Model ({shape})</div>
        <div className="text-[10px] text-slate-300 mt-1">WebGL unavailable in this context</div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full select-none"
      style={{ cursor: isPreview ? 'grab' : undefined }}
      onPointerDown={(e) => {
        if (!isPreview) return;
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        dragRef.current = {
          active: true,
          sx: e.clientX,
          sy: e.clientY,
          ox: rotOffsetRef.current.x,
          oy: rotOffsetRef.current.y,
        };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        rotOffsetRef.current = {
          x: dragRef.current.ox + (e.clientY - dragRef.current.sy) * 0.012,
          y: dragRef.current.oy + (e.clientX - dragRef.current.sx) * 0.012,
        };
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
    >
      <div ref={containerRef} className="w-full h-full" />
      {p.model3dFileName && (
        <div className="pointer-events-none absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[9px] text-cyan-200 truncate max-w-[90%]">
          {p.model3dFileName}
        </div>
      )}
    </div>
  );
};

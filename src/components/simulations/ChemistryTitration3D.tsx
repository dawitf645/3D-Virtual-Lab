import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TitrationParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: TitrationParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const ChemistryTitration3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const liquidMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const stirrerMeshRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 4, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -1.6);

    // Titration Stand & Rod
    const standMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
    const standBaseGeo = new THREE.BoxGeometry(2.5, 0.2, 3);
    const standBase = new THREE.Mesh(standBaseGeo, standMat);
    standBase.position.set(0, -1.3, 0);
    scene.add(standBase);

    const rodGeo = new THREE.CylinderGeometry(0.1, 0.1, 6, 16);
    const rod = new THREE.Mesh(rodGeo, standMat);
    rod.position.set(-0.8, 1.6, 0);
    scene.add(rod);

    // Burette Glass Tube (top)
    const buretteGeo = new THREE.CylinderGeometry(0.2, 0.2, 3.5, 16);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.95,
      opacity: 0.8,
      transparent: true,
      roughness: 0.1,
    });
    const burette = new THREE.Mesh(buretteGeo, glassMat);
    burette.position.set(0, 2.5, 0);
    scene.add(burette);

    // Liquid in Burette
    const buretteLiquidGeo = new THREE.CylinderGeometry(0.18, 0.18, 2.5, 16);
    const buretteLiquidMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 });
    const buretteLiquid = new THREE.Mesh(buretteLiquidGeo, buretteLiquidMat);
    buretteLiquid.position.set(0, 2.5, 0);
    scene.add(buretteLiquid);

    // Erlenmeyer Flask (bottom)
    const flaskGroup = new THREE.Group();
    flaskGroup.position.set(0, -0.6, 0);

    const flaskBodyGeo = new THREE.CylinderGeometry(0.3, 1.2, 1.5, 24);
    const flaskBody = new THREE.Mesh(flaskBodyGeo, glassMat);
    flaskGroup.add(flaskBody);

    // Liquid in Flask
    const flaskLiquidGeo = new THREE.CylinderGeometry(0.25, 1.1, 1.0, 24);
    const flaskLiquidMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      roughness: 0.2,
    });
    liquidMatRef.current = flaskLiquidMat;

    const flaskLiquid = new THREE.Mesh(flaskLiquidGeo, flaskLiquidMat);
    flaskLiquid.position.y = -0.2;
    flaskGroup.add(flaskLiquid);

    // Magnetic Stirrer Bar inside flask
    const stirrerGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 12);
    const stirrerMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const stirrer = new THREE.Mesh(stirrerGeo, stirrerMat);
    stirrer.rotation.x = Math.PI / 2;
    stirrer.position.y = -0.6;
    stirrerMeshRef.current = stirrer;
    flaskGroup.add(stirrer);

    scene.add(flaskGroup);

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      // Spin stirrer bar inside liquid
      if (stirrerMeshRef.current && params.stirrerSpeed > 0) {
        stirrerMeshRef.current.rotation.y += params.stirrerSpeed * 0.002;
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Compute pH & Dynamic Liquid Color based on NaOH added
  useEffect(() => {
    if (!liquidMatRef.current) return;

    // Calculate approximate pH for titration
    const vBase = params.baseAddedMl;
    let ph = 1.0;

    if (vBase < 25) {
      ph = 1.0 + (vBase / 25) * 2.5; // pH 1.0 -> 3.5
    } else if (vBase === 25) {
      ph = 7.0; // Equivalence point
    } else {
      ph = 7.0 + Math.min(((vBase - 25) / 25) * 6.5, 6.5); // pH 7.0 -> 13.5
    }

    let colorHex = 0xffffff;

    if (params.indicator === 'phenolphthalein') {
      if (ph < 8.2) {
        colorHex = 0xffffff; // Clear
      } else if (ph < 10) {
        colorHex = 0xf472b6; // Light pink
      } else {
        colorHex = 0xdb2777; // Vivid magenta
      }
    } else if (params.indicator === 'universal') {
      if (ph < 3) colorHex = 0xef4444; // Red
      else if (ph < 6) colorHex = 0xf59e0b; // Orange/Yellow
      else if (ph < 8) colorHex = 0x10b981; // Green (Neutral)
      else if (ph < 11) colorHex = 0x3b82f6; // Blue
      else colorHex = 0x8b5cf6; // Purple
    } else {
      // Bromothymol Blue
      if (ph < 6.0) colorHex = 0xfacc15; // Yellow
      else if (ph < 7.6) colorHex = 0x10b981; // Green
      else colorHex = 0x2563eb; // Blue
    }

    liquidMatRef.current.color.setHex(colorHex);
  }, [params.baseAddedMl, params.indicator]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material.wireframe = wireframe;
      }
    });
  }, [wireframe]);

  return <div ref={mountRef} className="w-full h-full min-h-[420px] rounded-2xl overflow-hidden relative" />;
};

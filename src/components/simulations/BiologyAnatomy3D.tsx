import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HeartParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: HeartParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const BiologyAnatomy3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const heartGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xef4444, 1.0);
    dirLight1.position.set(5, 5, 5);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x3b82f6, 0.8);
    dirLight2.position.set(-5, -5, 5);
    scene.add(dirLight2);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -2.5);

    // Heart Assembly Group
    const heartGroup = new THREE.Group();
    heartGroupRef.current = heartGroup;
    scene.add(heartGroup);

    // Main Ventricles Body
    const ventricleGeo = new THREE.SphereGeometry(1.6, 32, 32);
    ventricleGeo.scale(1, 1.4, 0.9);
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.4,
      metalness: 0.1,
    });
    const ventricles = new THREE.Mesh(ventricleGeo, heartMat);
    heartGroup.add(ventricles);

    // Aorta Arches (Red oxygenated blood)
    const aortaGeo = new THREE.TorusGeometry(0.8, 0.25, 16, 32, Math.PI * 0.8);
    const aortaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.2 });
    const aorta = new THREE.Mesh(aortaGeo, aortaMat);
    aorta.position.set(0.2, 1.6, 0);
    aorta.rotation.z = -Math.PI / 6;
    heartGroup.add(aorta);

    // Vena Cava Vein (Blue deoxygenated blood)
    const venaGeo = new THREE.CylinderGeometry(0.3, 0.3, 2.5, 16);
    const venaMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.2 });
    const vena = new THREE.Mesh(venaGeo, venaMat);
    vena.position.set(-0.8, 1.2, -0.2);
    heartGroup.add(vena);

    // Pulse Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      // Cardiac rhythm expansion / contraction
      if (heartGroupRef.current && params.isBeating) {
        const elapsedTime = clock.getElapsedTime();
        const bps = params.bpm / 60; // beats per second
        const scale = 1 + Math.sin(elapsedTime * bps * Math.PI * 2) * 0.08;
        heartGroupRef.current.scale.set(scale, scale, scale);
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
  }, [params.bpm, params.isBeating]);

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

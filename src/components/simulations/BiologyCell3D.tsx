import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CellParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: CellParams;
  wireframe: boolean;
  autoRotate: boolean;
  onSelectOrganelle?: (name: string) => void;
}

export const BiologyCell3D: React.FC<Props> = ({ params, wireframe, autoRotate, onSelectOrganelle }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x06b6d4, 1.2, 20);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -2.2);

    // Cell Group
    const cellGroup = new THREE.Group();
    scene.add(cellGroup);

    // Explode multiplier factor
    const expFactor = (params.explodeDistance / 100) * 2.5;

    // 1. Cell Membrane / Wall
    const isPlant = params.cellType === 'plant';
    const cellGeo = isPlant ? new THREE.BoxGeometry(3.5, 3.5, 3.5) : new THREE.SphereGeometry(2.5, 32, 32);
    const cellMat = new THREE.MeshPhysicalMaterial({
      color: isPlant ? 0x10b981 : 0xec4899,
      transmission: 0.85,
      opacity: 0.6,
      transparent: true,
      roughness: 0.1,
    });
    const membrane = new THREE.Mesh(cellGeo, cellMat);
    cellGroup.add(membrane);

    // 2. Nucleus (Center)
    const nucGeo = new THREE.SphereGeometry(0.8, 24, 24);
    const nucMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.3 });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.position.set(0, expFactor * 0.5, 0);
    nucleus.name = 'Nucleus';
    cellGroup.add(nucleus);

    // Nucleolus inside Nucleus
    const nucleolusGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const nucleolusMat = new THREE.MeshStandardMaterial({ color: 0x6d28d9 });
    const nucleolus = new THREE.Mesh(nucleolusGeo, nucleolusMat);
    nucleus.add(nucleolus);

    // 3. Mitochondria (2 or 3 around nucleus)
    const mitoGeo = new THREE.CapsuleGeometry(0.2, 0.6, 8, 16);
    const mitoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.3 });

    const mito1 = new THREE.Mesh(mitoGeo, mitoMat);
    mito1.position.set(1.4 + expFactor, 0.8 + expFactor, 0.5);
    mito1.rotation.z = Math.PI / 4;
    mito1.name = 'Mitochondria';
    cellGroup.add(mito1);

    const mito2 = new THREE.Mesh(mitoGeo, mitoMat);
    mito2.position.set(-1.4 - expFactor, -0.6 - expFactor, -0.5);
    mito2.rotation.x = Math.PI / 3;
    mito2.name = 'Mitochondria';
    cellGroup.add(mito2);

    // 4. Endoplasmic Reticulum / Golgi
    const golgiGeo = new THREE.TorusGeometry(0.6, 0.1, 12, 24, Math.PI);
    const golgiMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const golgi = new THREE.Mesh(golgiGeo, golgiMat);
    golgi.position.set(-1.0 - expFactor, 1.2 + expFactor, 0);
    golgi.rotation.x = Math.PI / 2;
    golgi.name = 'Golgi Apparatus';
    cellGroup.add(golgi);

    // Raycaster for clicking organelles
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleClick = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(cellGroup.children, true);

      if (intersects.length > 0) {
        const hit = intersects[0].object;
        if (hit.name && onSelectOrganelle) {
          onSelectOrganelle(hit.name);
        }
      }
    };

    renderer.domElement.addEventListener('click', handleClick);

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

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
      renderer.domElement.removeEventListener('click', handleClick);
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [params.cellType, params.explodeDistance]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material.wireframe = wireframe;
      }
    });
  }, [wireframe]);

  return <div ref={mountRef} className="w-full h-full min-h-[420px] rounded-2xl overflow-hidden relative cursor-pointer" />;
};

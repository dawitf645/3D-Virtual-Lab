import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OpticsParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: OpticsParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const PhysicsOptics3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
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
    camera.position.set(0, 6, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x38bdf8, 1, 20);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 14, 0.4, 8, -1.2);

    // 1. Triangular Glass Prism
    const prismShape = new THREE.Shape();
    prismShape.moveTo(-1.5, -1);
    prismShape.lineTo(1.5, -1);
    prismShape.lineTo(0, 1.5);
    prismShape.closePath();

    const extrudeSettings = { depth: 2, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
    const prismGeo = new THREE.ExtrudeGeometry(prismShape, extrudeSettings);
    prismGeo.center();

    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.9,
      opacity: 1,
      transparent: true,
      roughness: 0,
      ior: params.refractiveIndex,
      reflectivity: 0.5,
    });

    const prismMesh = new THREE.Mesh(prismGeo, prismMat);
    prismMesh.position.set(0, 1.2, 0);
    scene.add(prismMesh);

    // 2. Laser Emitter
    const laserEmitterGroup = new THREE.Group();
    const emitterGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 16);
    const emitterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
    const emitter = new THREE.Mesh(emitterGeo, emitterMat);
    emitter.rotation.z = Math.PI / 2;
    laserEmitterGroup.add(emitter);

    scene.add(laserEmitterGroup);

    // Laser Rays
    const rayMat = new THREE.MeshBasicMaterial({ color: params.laserColor });

    // Incident Ray Line Mesh
    const incidentGeo = new THREE.CylinderGeometry(0.04, 0.04, 1, 8);
    const incidentRay = new THREE.Mesh(incidentGeo, rayMat);
    scene.add(incidentRay);

    // Refracted Ray Line Mesh
    const refractedGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 8);
    const refractedRay = new THREE.Mesh(refractedGeo, rayMat);
    scene.add(refractedRay);

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      // Calculate angles based on Snell's Law: n1 * sin(t1) = n2 * sin(t2)
      const t1Rad = (params.incidenceAngle * Math.PI) / 180;
      const n1 = 1.0; // Air
      const n2 = params.refractiveIndex;
      const sinT2 = (n1 * Math.sin(t1Rad)) / n2;
      const t2Rad = Math.asin(Math.min(sinT2, 1.0));

      // Laser Emitter Position
      const emitterDist = 4;
      const laserX = -Math.sin(t1Rad) * emitterDist;
      const laserZ = Math.cos(t1Rad) * emitterDist;
      laserEmitterGroup.position.set(laserX, 1.2, laserZ);
      laserEmitterGroup.lookAt(0, 1.2, 0);

      // Incident Ray
      incidentRay.position.set(laserX / 2, 1.2, laserZ / 2);
      incidentRay.scale.set(1, emitterDist, 1);
      incidentRay.quaternion.copy(laserEmitterGroup.quaternion);
      incidentRay.rotateX(Math.PI / 2);

      // Refracted Ray exiting prism
      const refractX = Math.sin(t2Rad) * 3;
      const refractZ = Math.cos(t2Rad) * 3;
      refractedRay.position.set(refractX / 2, 1.2, refractZ / 2);
      refractedRay.scale.set(1, 3, 1);
      refractedRay.lookAt(refractX, 1.2, refractZ);
      refractedRay.rotateX(Math.PI / 2);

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
  }, [params.incidenceAngle, params.refractiveIndex, params.laserColor]);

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

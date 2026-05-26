import React, { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * SignalLinesLoader — A premium Three.js animated signal lines loader.
 * Animated lines with glowing signals traveling along curved paths.
 * Uses bloom post-processing for a premium glowing effect.
 */

const PARAMS = {
    colorBg: '#080808',
    colorLine: '#373f48',
    colorSignal: '#8fc9ff',
    lineCount: 60,
    spreadHeight: 25,
    spreadDepth: 0,
    curveLength: 40,
    straightLength: 80,
    curvePower: 0.83,
    waveSpeed: 2.5,
    waveHeight: 0.15,
    lineOpacity: 0.5,
    signalCount: 70,
    speedGlobal: 0.35,
    trailLength: 3,
    bloomStrength: 2.5,
    bloomRadius: 0.4,
    segmentCount: 120,
};

const SIGNAL_COLORS = [
    new THREE.Color('#22d3ee'), // cyan
    new THREE.Color('#6366f1'), // indigo
    new THREE.Color('#a855f7'), // purple
    new THREE.Color('#f472b6'), // pink
];

function pickColor() {
    return SIGNAL_COLORS[Math.floor(Math.random() * SIGNAL_COLORS.length)];
}

function getPathPoint(t, lineIndex, time, p) {
    const totalLen = p.curveLength + p.straightLength;
    const currentX = -p.curveLength + t * totalLen;
    let y = 0;
    let z = 0;
    const spreadFactor = (lineIndex / p.lineCount - 0.5) * 2;

    if (currentX < 0) {
        const ratio = (currentX + p.curveLength) / p.curveLength;
        let shapeFactor = (Math.cos(ratio * Math.PI) + 1) / 2;
        shapeFactor = Math.pow(shapeFactor, p.curvePower);
        y = spreadFactor * p.spreadHeight * shapeFactor;
        z = spreadFactor * p.spreadDepth * shapeFactor;
        const wave = Math.sin(time * p.waveSpeed + currentX * 0.1 + lineIndex) * p.waveHeight * shapeFactor;
        y += wave;
    }
    return new THREE.Vector3(currentX, y, z);
}

const SignalLinesLoader = ({ className = '', style = {} }) => {
    const containerRef = useRef(null);
    const cleanupRef = useRef(null);

    const initScene = useCallback(() => {
        const container = containerRef.current;
        if (!container) return;

        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width === 0 || height === 0) return;

        // Scene
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(PARAMS.colorBg);
        scene.fog = new THREE.FogExp2(PARAMS.colorBg, 0.003);

        // Camera
        const camera = new THREE.PerspectiveCamera(45, width / height, 1, 1000);
        camera.position.set(0, 0, 70);
        camera.lookAt(0, 0, 0);

        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.appendChild(renderer.domElement);

        // Content group (centered)
        const contentGroup = new THREE.Group();
        contentGroup.position.set((PARAMS.curveLength - PARAMS.straightLength) / 2, 0, 0);
        scene.add(contentGroup);

        // Post-processing
        const composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(width, height),
            PARAMS.bloomStrength,
            PARAMS.bloomRadius,
            0.85
        );
        bloomPass.threshold = 0;
        composer.addPass(bloomPass);

        // Materials
        const bgMaterial = new THREE.LineBasicMaterial({
            color: PARAMS.colorLine,
            transparent: true,
            opacity: PARAMS.lineOpacity,
            depthWrite: false,
        });

        const signalMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: false,
            transparent: true,
        });

        // Build lines
        const backgroundLines = [];
        for (let i = 0; i < PARAMS.lineCount; i++) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(PARAMS.segmentCount * 3);
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const line = new THREE.Line(geometry, bgMaterial);
            line.userData = { id: i };
            line.renderOrder = 0;
            contentGroup.add(line);
            backgroundLines.push(line);
        }

        // Build signals
        const signals = [];
        const maxTrail = 150;
        for (let i = 0; i < PARAMS.signalCount; i++) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(maxTrail * 3);
            const colors = new Float32Array(maxTrail * 3);
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            const mesh = new THREE.Line(geometry, signalMaterial);
            mesh.frustumCulled = false;
            mesh.renderOrder = 1;
            contentGroup.add(mesh);
            signals.push({
                mesh,
                laneIndex: Math.floor(Math.random() * PARAMS.lineCount),
                speed: 0.2 + Math.random() * 0.5,
                progress: Math.random(),
                history: [],
                assignedColor: pickColor(),
            });
        }

        // Animation
        const clock = new THREE.Clock();
        let animId;

        function animate() {
            animId = requestAnimationFrame(animate);
            const time = clock.getElapsedTime();

            // Update lines
            backgroundLines.forEach((line) => {
                const positions = line.geometry.attributes.position.array;
                const lineId = line.userData.id;
                for (let j = 0; j < PARAMS.segmentCount; j++) {
                    const t = j / (PARAMS.segmentCount - 1);
                    const vec = getPathPoint(t, lineId, time, PARAMS);
                    positions[j * 3] = vec.x;
                    positions[j * 3 + 1] = vec.y;
                    positions[j * 3 + 2] = vec.z;
                }
                line.geometry.attributes.position.needsUpdate = true;
            });

            // Update signals
            signals.forEach((sig) => {
                sig.progress += sig.speed * 0.005 * PARAMS.speedGlobal;
                if (sig.progress > 1.0) {
                    sig.progress = 0;
                    sig.laneIndex = Math.floor(Math.random() * PARAMS.lineCount);
                    sig.history = [];
                    sig.assignedColor = pickColor();
                }
                const pos = getPathPoint(sig.progress, sig.laneIndex, time, PARAMS);
                sig.history.push(pos);
                if (sig.history.length > PARAMS.trailLength + 1) sig.history.shift();

                const positions = sig.mesh.geometry.attributes.position.array;
                const colors = sig.mesh.geometry.attributes.color.array;
                const drawCount = Math.max(1, PARAMS.trailLength);
                const currentLen = sig.history.length;

                for (let i = 0; i < drawCount; i++) {
                    let index = currentLen - 1 - i;
                    if (index < 0) index = 0;
                    const p = sig.history[index] || new THREE.Vector3();
                    positions[i * 3] = p.x;
                    positions[i * 3 + 1] = p.y;
                    positions[i * 3 + 2] = p.z;
                    let alpha = PARAMS.trailLength > 0 ? Math.max(0, 1 - i / PARAMS.trailLength) : 1;
                    colors[i * 3] = sig.assignedColor.r * alpha;
                    colors[i * 3 + 1] = sig.assignedColor.g * alpha;
                    colors[i * 3 + 2] = sig.assignedColor.b * alpha;
                }
                sig.mesh.geometry.setDrawRange(0, drawCount);
                sig.mesh.geometry.attributes.position.needsUpdate = true;
                sig.mesh.geometry.attributes.color.needsUpdate = true;
            });

            composer.render();
        }

        animate();

        // Resize handler
        const handleResize = () => {
            const w = container.clientWidth;
            const h = container.clientHeight;
            if (w === 0 || h === 0) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
            composer.setSize(w, h);
        };
        window.addEventListener('resize', handleResize);

        // Cleanup function
        cleanupRef.current = () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', handleResize);

            // Dispose geometries
            backgroundLines.forEach((l) => {
                contentGroup.remove(l);
                l.geometry.dispose();
            });
            signals.forEach((s) => {
                contentGroup.remove(s.mesh);
                s.mesh.geometry.dispose();
            });
            bgMaterial.dispose();
            signalMaterial.dispose();
            renderer.dispose();

            if (container.contains(renderer.domElement)) {
                container.removeChild(renderer.domElement);
            }
        };
    }, []);

    useEffect(() => {
        initScene();
        return () => {
            if (cleanupRef.current) cleanupRef.current();
        };
    }, [initScene]);

    return (
        <div className={`signal-lines-loader ${className}`} style={style}>
            <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: 'inherit', overflow: 'hidden' }} />
            {/* Label overlay */}
            <div className="signal-lines-label">
                <span className="signal-lines-dot" />
                <span className="signal-lines-text">Processing</span>
                <span className="signal-lines-dot" />
            </div>
        </div>
    );
};

export default SignalLinesLoader;

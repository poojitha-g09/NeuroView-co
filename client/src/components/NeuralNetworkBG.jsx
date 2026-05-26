import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function NeuralNetworkBG() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvasElement = canvasRef.current;
        if (!canvasElement) return;

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x000000, 0.002);

        const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(0, 8, 28);
        camera.lookAt(0, 0, 0);

        // Remove post-processing and use native renderer features for performance
        const renderer = new THREE.WebGLRenderer({
            canvas: canvasElement,
            antialias: false, // Turn off antialias for performance
            powerPreference: "high-performance",
            alpha: true
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        // Lock to 1.0 for maximum performance
        renderer.setPixelRatio(1);
        renderer.setClearColor(0x050508); // Match the background styling

        function createStarfield() {
            const count = 3000; // Drastically reduce particle count
            const positions = [];
            const colors = [];
            for (let i = 0; i < count; i++) {
                const r = THREE.MathUtils.randFloat(50, 150);
                const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
                const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
                positions.push(
                    r * Math.sin(phi) * Math.cos(theta),
                    r * Math.sin(phi) * Math.sin(theta),
                    r * Math.cos(phi)
                );
                const colorChoice = Math.random();
                if (colorChoice < 0.7) {
                    colors.push(1, 1, 1);
                } else if (colorChoice < 0.85) {
                    colors.push(0.7, 0.8, 1);
                } else {
                    colors.push(1, 0.9, 0.8);
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            // Standard point material instead of custom shader for performance
            const mat = new THREE.PointsMaterial({
                size: 0.15,
                vertexColors: true,
                transparent: true,
                opacity: 0.8,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            return new THREE.Points(geo, mat);
        }

        const starField = createStarfield();
        scene.add(starField);

        class Node {
            constructor(position, level = 0, type = 0) {
                this.position = position;
                this.connections = [];
                this.level = level;
                this.type = type;
            }
            addConnection(node, strength = 1.0) {
                if (!this.isConnectedTo(node)) {
                    this.connections.push({ node, strength });
                    node.connections.push({ node: this, strength });
                }
            }
            isConnectedTo(node) {
                return this.connections.some(conn => conn.node === node);
            }
        }

        const densityFactor = 0.5; // Very low density to remove lag

        function generateCrystallineSphere() {
            let nodes = [];
            let rootNode = new Node(new THREE.Vector3(0, 0, 0), 0, 0);
            nodes.push(rootNode);
            const layers = 5;
            const goldenRatio = (1 + Math.sqrt(5)) / 2;
            for (let layer = 1; layer <= layers; layer++) {
                const radius = layer * 4;
                const numPoints = Math.floor(layer * 12 * densityFactor);
                for (let i = 0; i < numPoints; i++) {
                    const phi = Math.acos(1 - 2 * (i + 0.5) / numPoints);
                    const theta = 2 * Math.PI * i / goldenRatio;
                    const pos = new THREE.Vector3(
                        radius * Math.sin(phi) * Math.cos(theta),
                        radius * Math.sin(phi) * Math.sin(theta),
                        radius * Math.cos(phi)
                    );
                    const node = new Node(pos, layer, 0);
                    nodes.push(node);
                    if (layer > 1) {
                        const prevLayerNodes = nodes.filter(n => n.level === layer - 1 && n !== rootNode);
                        prevLayerNodes.sort((a, b) => pos.distanceTo(a.position) - pos.distanceTo(b.position));
                        for (let j = 0; j < Math.min(2, prevLayerNodes.length); j++) {
                            node.addConnection(prevLayerNodes[j], 1.0);
                        }
                    } else {
                        rootNode.addConnection(node, 0.9);
                    }
                }
            }
            return { nodes, rootNode };
        }

        const neuralNetwork = generateCrystallineSphere();
        const palette = [
            new THREE.Color(0x667eea),
            new THREE.Color(0x764ba2),
            new THREE.Color(0xf093fb),
            new THREE.Color(0x9d50bb),
            new THREE.Color(0x6e48aa)
        ];

        // Nodes Mesh
        const nodesGeometry = new THREE.BufferGeometry();
        const nodePositions = [];
        const nodeColors = [];
        neuralNetwork.nodes.forEach((node) => {
            nodePositions.push(node.position.x, node.position.y, node.position.z);
            const colorIndex = Math.min(node.level, palette.length - 1);
            const baseColor = palette[colorIndex % palette.length].clone();
            nodeColors.push(baseColor.r, baseColor.g, baseColor.b);
        });
        nodesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(nodePositions, 3));
        nodesGeometry.setAttribute('color', new THREE.Float32BufferAttribute(nodeColors, 3));

        // Use PointsMaterial instead of custom shader points
        const nodesMaterial = new THREE.PointsMaterial({
            size: 0.8,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const nodesMesh = new THREE.Points(nodesGeometry, nodesMaterial);

        // Connections Mesh
        const connectionsGeometry = new THREE.BufferGeometry();
        const connectionPositions = [];
        const connectionColors = [];
        const processedConnections = new Set();

        neuralNetwork.nodes.forEach((node, nodeIndex) => {
            node.connections.forEach(connection => {
                const connectedNode = connection.node;
                const connectedIndex = neuralNetwork.nodes.indexOf(connectedNode);
                if (connectedIndex === -1) return;
                const key = [Math.min(nodeIndex, connectedIndex), Math.max(nodeIndex, connectedIndex)].join('-');
                if (!processedConnections.has(key)) {
                    processedConnections.add(key);
                    connectionPositions.push(node.position.x, node.position.y, node.position.z);
                    connectionPositions.push(connectedNode.position.x, connectedNode.position.y, connectedNode.position.z);

                    const avgLevel = Math.min(Math.floor((node.level + connectedNode.level) / 2), palette.length - 1);
                    const baseColor = palette[avgLevel % palette.length].clone();
                    connectionColors.push(baseColor.r, baseColor.g, baseColor.b);
                    connectionColors.push(baseColor.r, baseColor.g, baseColor.b);
                }
            });
        });
        connectionsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(connectionPositions, 3));
        connectionsGeometry.setAttribute('color', new THREE.Float32BufferAttribute(connectionColors, 3));

        // Native Line material is way faster
        const connectionsMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const connectionsMesh = new THREE.LineSegments(connectionsGeometry, connectionsMaterial);

        // Group everything to slightly rotate it for a non-dead effect
        const networkGroup = new THREE.Group();
        networkGroup.add(nodesMesh);
        networkGroup.add(connectionsMesh);
        scene.add(networkGroup);

        const clock = new THREE.Clock();
        let animationId;

        function animate() {
            animationId = requestAnimationFrame(animate);
            const t = clock.getElapsedTime();

            // Very slow, lag-free rotation
            networkGroup.rotation.y = t * 0.05;
            networkGroup.rotation.z = Math.sin(t * 0.02) * 0.1;

            starField.rotation.y = t * 0.02;

            renderer.render(scene, camera);
        }

        let resizeTimeout;
        function onWindowResize() {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }, 200);
        }
        window.addEventListener('resize', onWindowResize);

        animate(); // kickstart

        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener('resize', onWindowResize);
            if (renderer) renderer.dispose();
            nodesGeometry.dispose();
            nodesMaterial.dispose();
            connectionsGeometry.dispose();
            connectionsMaterial.dispose();
        };
    }, []);

    return (
        <div className="fixed inset-0 z-0 overflow-hidden bg-[#050508] pointer-events-none">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />
        </div>
    );
}

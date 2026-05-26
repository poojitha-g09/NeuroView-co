import React, { useEffect, useRef } from 'react';

/**
 * TubesCursorBG - Interactive 3D tubes that follow the mouse cursor
 * Uses threejs-components TubesCursor loaded via CDN
 * Colors are matched to the NeuroView theme (cyan, indigo, purple)
 */
const TubesCursorBG = () => {
    const canvasRef = useRef(null);
    const appRef = useRef(null);

    useEffect(() => {
        let isMounted = true;

        const loadTubesCursor = async () => {
            try {
                // Dynamically import TubesCursor from CDN
                const module = await import(
                    /* webpackIgnore: true */
                    'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js'
                );
                const TubesCursor = module.default;

                if (!isMounted || !canvasRef.current) return;

                // Initialize with NeuroView theme colors
                const app = TubesCursor(canvasRef.current, {
                    tubes: {
                        colors: ['#22d3ee', '#6366f1', '#c084fc'], // cyan, indigo, purple
                        lights: {
                            intensity: 180,
                            colors: ['#22d3ee', '#6366f1', '#a855f7', '#f472b6'] // cyan, indigo, purple, pink
                        }
                    }
                });

                appRef.current = app;
            } catch (err) {
                console.warn('TubesCursor failed to load:', err);
            }
        };

        loadTubesCursor();

        return () => {
            isMounted = false;
            // Cleanup: dispose renderer if possible
            if (appRef.current && appRef.current.dispose) {
                appRef.current.dispose();
            }
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            id="tubes-cursor-canvas"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                zIndex: 0,
                pointerEvents: 'none',
                opacity: 0.35,
            }}
        />
    );
};

export default TubesCursorBG;

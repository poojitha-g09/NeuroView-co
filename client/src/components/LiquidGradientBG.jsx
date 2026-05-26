import React from 'react';

/**
 * LiquidGradientBG - Pure CSS animated liquid gradient background
 * Creates multiple morphing blobs with blend modes for a lava-lamp effect.
 * Replaces the static ambient background blobs in App.jsx.
 */
const LiquidGradientBG = () => {
    return (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {/* Base gradient layer - slow rotation */}
            <div className="liquid-base-layer" />

            {/* Blob 1 - Cyan top-left */}
            <div
                className="liquid-blob"
                style={{
                    width: '45vw',
                    height: '45vw',
                    top: '-12%',
                    left: '-8%',
                    background: 'radial-gradient(circle, rgba(34,211,238,0.4) 0%, rgba(34,211,238,0) 70%)',
                    animationDelay: '0s',
                    animationDuration: '18s',
                }}
            />

            {/* Blob 2 - Indigo center-right */}
            <div
                className="liquid-blob"
                style={{
                    width: '50vw',
                    height: '50vw',
                    top: '20%',
                    right: '-15%',
                    background: 'radial-gradient(circle, rgba(99,102,241,0.35) 0%, rgba(99,102,241,0) 70%)',
                    animationDelay: '-5s',
                    animationDuration: '22s',
                }}
            />

            {/* Blob 3 - Purple bottom-left */}
            <div
                className="liquid-blob"
                style={{
                    width: '40vw',
                    height: '40vw',
                    bottom: '-10%',
                    left: '10%',
                    background: 'radial-gradient(circle, rgba(168,85,247,0.35) 0%, rgba(168,85,247,0) 70%)',
                    animationDelay: '-10s',
                    animationDuration: '20s',
                }}
            />

            {/* Blob 4 - Orange accent (from liquid gradient demo) */}
            <div
                className="liquid-blob"
                style={{
                    width: '35vw',
                    height: '35vw',
                    top: '50%',
                    left: '30%',
                    background: 'radial-gradient(circle, rgba(241,90,34,0.2) 0%, rgba(241,90,34,0) 70%)',
                    animationDelay: '-7s',
                    animationDuration: '25s',
                }}
            />

            {/* Blob 5 - Pink highlight bottom-right */}
            <div
                className="liquid-blob"
                style={{
                    width: '30vw',
                    height: '30vw',
                    bottom: '5%',
                    right: '5%',
                    background: 'radial-gradient(circle, rgba(244,114,182,0.25) 0%, rgba(244,114,182,0) 70%)',
                    animationDelay: '-3s',
                    animationDuration: '16s',
                }}
            />

            {/* Noise overlay for film grain texture */}
            <div className="liquid-noise-overlay" />
        </div>
    );
};

export default LiquidGradientBG;

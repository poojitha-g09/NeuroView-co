import React, { useEffect, useRef } from 'react';

/**
 * LiquidMetalButton — A premium button with a liquid metal WebGL shader background.
 * Uses @paper-design/shaders loaded dynamically from CDN.
 * 
 * Props:
 * - children: Button content
 * - onClick: Click handler
 * - type: Button type (default: 'button')
 * - disabled: Disabled state
 * - className: Additional CSS classes
 * - style: Additional inline styles
 */
const LiquidMetalButton = ({
    children,
    onClick,
    type = 'button',
    disabled = false,
    className = '',
    style = {},
}) => {
    const shaderRef = useRef(null);
    const mountRef = useRef(null);

    useEffect(() => {
        let isMounted = true;

        const loadShader = async () => {
            try {
                const { liquidMetalFragmentShader, ShaderMount } = await import(
                    /* webpackIgnore: true */
                    'https://esm.sh/@paper-design/shaders'
                );

                if (!isMounted || !shaderRef.current) return;

                mountRef.current = new ShaderMount(
                    shaderRef.current,
                    liquidMetalFragmentShader,
                    {
                        u_repetition: 2.5,
                        u_softness: 0.8,
                        u_shiftRed: 0.2,
                        u_shiftBlue: 0.2,
                        u_distortion: 0,
                        u_contour: 0,
                        u_angle: 100,
                        u_scale: 2.0,
                        u_shape: 0,
                        u_offsetX: 0,
                        u_offsetY: 0,
                    },
                    undefined,
                    0.25
                );
            } catch (err) {
                console.warn('LiquidMetalButton shader failed to load:', err);
            }
        };

        loadShader();

        return () => {
            isMounted = false;
            if (mountRef.current && mountRef.current.dispose) {
                mountRef.current.dispose();
            }
        };
    }, []);

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`liquid-metal-btn ${className}`}
            style={style}
        >
            {/* Shader background layer — must have explicit dimensions for ShaderMount */}
            <div
                ref={shaderRef}
                className="liquid-metal-shader"
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
            />

            {/* Animated conic gradient border */}
            <div className="liquid-metal-border" />

            {/* Button content */}
            <span className="liquid-metal-content">
                {children}
            </span>
        </button>
    );
};

export default LiquidMetalButton;

import React, { useRef, useCallback } from 'react';

const TiltCard = ({ children, className = "" }) => {
    const cardRef = useRef(null);
    const glareRef = useRef(null);
    const edgeRef = useRef(null);

    const handleMouseMove = useCallback((e) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const rotateX = ((y - cy) / cy) * -8;
        const rotateY = ((x - cx) / cx) * 8;
        const gx = (x / rect.width) * 100;
        const gy = (y / rect.height) * 100;

        // Direct DOM mutation — zero React re-renders
        cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
        if (glareRef.current) {
            glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 80%)`;
            glareRef.current.style.opacity = '1';
        }
        if (edgeRef.current) {
            edgeRef.current.style.opacity = '1';
            edgeRef.current.style.boxShadow = '0 0 20px rgba(6,182,212,0.15)';
        }
    }, []);

    const handleMouseEnter = useCallback(() => {
        if (cardRef.current) cardRef.current.style.transition = 'transform 0.15s ease-out';
    }, []);

    const handleMouseLeave = useCallback(() => {
        if (cardRef.current) {
            cardRef.current.style.transition = 'transform 0.4s ease-out';
            cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
        }
        if (glareRef.current) glareRef.current.style.opacity = '0';
        if (edgeRef.current) {
            edgeRef.current.style.opacity = '0';
            edgeRef.current.style.boxShadow = 'none';
        }
    }, []);

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`relative preserve-3d ${className}`}
            style={{ willChange: 'transform', transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)' }}
        >
            {children}

            {/* Holographic Glare Overlay */}
            <div
                ref={glareRef}
                className="absolute inset-0 pointer-events-none rounded-xl z-50 mix-blend-overlay"
                style={{ opacity: 0, transition: 'opacity 0.3s ease-out' }}
            />

            {/* Edge Reflection */}
            <div
                ref={edgeRef}
                className="absolute inset-0 rounded-xl pointer-events-none z-50"
                style={{
                    border: '1px solid rgba(255,255,255,0.08)',
                    opacity: 0,
                    transition: 'opacity 0.3s ease-out',
                }}
            />
        </div>
    );
};

export default TiltCard;

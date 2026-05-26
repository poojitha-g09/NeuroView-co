import React, { useEffect, useRef } from 'react';

const CustomCursor = () => {
    const cursorRef = useRef(null); // The Ring
    const dotRef = useRef(null);    // The Dot

    // All state stored in refs — zero React re-renders
    const mouse = useRef({ x: -100, y: -100 });
    const ring = useRef({ x: -100, y: -100 });
    const isHovering = useRef(false);
    const isClicked = useRef(false);
    const rafId = useRef(null);

    useEffect(() => {
        document.body.classList.add('custom-cursor-enabled');

        const onMouseMove = (e) => {
            mouse.current = { x: e.clientX, y: e.clientY };
        };

        const onMouseDown = () => {
            isClicked.current = true;
        };
        const onMouseUp = () => {
            isClicked.current = false;
        };

        const onMouseOver = (e) => {
            const target = e.target;
            isHovering.current = !!(
                target.tagName === 'BUTTON' ||
                target.tagName === 'A' ||
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.closest('button') ||
                target.closest('a') ||
                target.closest('.cursor-pointer') ||
                target.closest('.interactive') ||
                getComputedStyle(target).cursor === 'pointer'
            );
        };

        window.addEventListener('mousemove', onMouseMove, { passive: true });
        window.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('mouseover', onMouseOver, { passive: true });

        // Single persistent rAF loop — no React state updates at all
        const LAG = 0.15;
        const loop = () => {
            ring.current.x += (mouse.current.x - ring.current.x) * LAG;
            ring.current.y += (mouse.current.y - ring.current.y) * LAG;

            if (dotRef.current) {
                dotRef.current.style.transform = `translate3d(${mouse.current.x}px,${mouse.current.y}px,0)`;
            }
            if (cursorRef.current) {
                const scale = isClicked.current ? 0.8 : isHovering.current ? 1.5 : 1;
                cursorRef.current.style.transform = `translate3d(${ring.current.x}px,${ring.current.y}px,0) scale(${scale})`;
                if (isHovering.current) {
                    cursorRef.current.classList.add('hovering');
                } else {
                    cursorRef.current.classList.remove('hovering');
                }
            }

            rafId.current = requestAnimationFrame(loop);
        };

        rafId.current = requestAnimationFrame(loop);

        return () => {
            document.body.classList.remove('custom-cursor-enabled');
            cancelAnimationFrame(rafId.current);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('mouseover', onMouseOver);
        };
    }, []);

    return (
        <>
            <div ref={dotRef} className="custom-cursor-dot" />
            <div ref={cursorRef} className="custom-cursor-ring" />
        </>
    );
};

export default CustomCursor;

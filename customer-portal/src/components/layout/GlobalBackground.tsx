"use client";

import { motion } from "framer-motion";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";

export function GlobalBackground() {
    const { reduceMotion } = usePerformanceMode();

    return (
        <div
            className="fixed inset-0 z-[-1] overflow-hidden bg-background"
            style={{
                maskImage: 'linear-gradient(to bottom, transparent 0px, black 80px, black calc(100% - 150px), transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0px, black 80px, black calc(100% - 150px), transparent 100%)',
            }}
        >
            {/* Atmospheric Gradient Base (hero video lives only in Hero.tsx on /) */}
            <div className="h-full w-full bg-[radial-gradient(circle_at_30%_20%,rgba(124,58,237,0.16),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(6,182,212,0.12),transparent_40%),linear-gradient(180deg,rgba(2,6,23,0.9),rgba(2,6,23,1))]" />

            {/* Cinematic Overlays */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 bg-background/20" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,hsl(var(--background))_100%)]" />

                {/* Dot Matrix Pattern */}
                <div
                    className="absolute inset-0 opacity-[0.15]"
                    style={{
                        backgroundImage: `radial-gradient(hsl(var(--primary)) 0.5px, transparent 0.5px)`,
                        backgroundSize: '32px 32px',
                        maskImage: 'radial-gradient(circle at center, black, transparent 80%)',
                    }}
                />

                {/* Horizontal Scanline Beams */}
                {!reduceMotion && (
                    <motion.div
                        animate={{ y: ["-100%", "200%"] }}
                        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-x-0 h-[30%] bg-gradient-to-b from-transparent via-primary/5 to-transparent mix-blend-overlay"
                    />
                )}
            </div>

            {/* Brand Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[140px] rounded-full mix-blend-screen" />
            <div className="absolute bottom-[10%] right-[-5%] w-[40%] h-[40%] bg-accent/5 blur-[100px] rounded-full mix-blend-overlay" />

            {/* Bottom Blending Gradient */}
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent z-10" />
        </div>
    );
}

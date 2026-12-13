import type { ReactNode } from "react";

export type SpriteProps = { size?: number; className?: string };

/** Base of the pixel art (docs/Design-System-FBI.md 3.1). Sprites are decoration only. */
export function PixelSprite({ grid, size, className, children }: SpriteProps & { grid: number; children: ReactNode }) {
    return (
        <svg
            aria-hidden="true"
            focusable="false"
            width={size}
            height={size}
            viewBox={`0 0 ${grid} ${grid}`}
            shapeRendering="crispEdges"
            className={className}
        >
            {children}
        </svg>
    );
}

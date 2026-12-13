import { PixelSprite, type SpriteProps } from "./pixelSprite";

/** The player, shown next to the username. */
export function AvatarSprite({ size = 20, className }: SpriteProps) {
    return (
        <PixelSprite grid={6} size={size} className={className}>
            <path fill="#ffd23f" d="M2 0h2v3H2z"/>
            <path fill="#2de2e6" d="M1 3h4v1h1v2H0V4h1z"/>
        </PixelSprite>
    );
}

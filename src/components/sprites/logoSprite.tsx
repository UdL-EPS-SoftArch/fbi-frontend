import { PixelSprite, type SpriteProps } from "./pixelSprite";

/** Mini arcade cabinet, the logo of the platform. */
export function LogoSprite({ size = 40, className }: SpriteProps) {
    return (
        <PixelSprite grid={10} size={size} className={className}>
            <path fill="#ff3d8b" d="M2 0h6v1H2zM1 1h8v6H1zM2 7h6v3H2z"/>
            <path fill="#05030f" d="M2 2h6v4H2z"/>
            <path fill="#2de2e6" d="M3 3h1v1H3zM6 3h1v1H6zM4 4h2v1H4z"/>
            <path fill="#ffd23f" d="M3 7h1v1H3zM6 7h1v1H6z"/>
        </PixelSprite>
    );
}

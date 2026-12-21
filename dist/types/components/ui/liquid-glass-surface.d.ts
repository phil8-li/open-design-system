import * as React from "react";
export type LiquidGlassSurfaceProps = {
    className?: string;
    style?: React.CSSProperties;
    radius?: number;
    scale?: number;
    blur?: number;
    saturation?: number;
    border?: number;
    aberrationIntensity?: number;
    dispersion?: number;
    borderColor?: string;
    glassColor?: string;
    lens?: string;
    quality?: string;
    effectMode?: string;
};
export declare const LiquidGlassSurface: React.NamedExoticComponent<LiquidGlassSurfaceProps>;
export default LiquidGlassSurface;

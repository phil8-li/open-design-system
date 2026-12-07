export declare function tunedSurfaceRadius(px: number, role?: "card" | "surface"): string;
/** Numeric bridge for the glass renderer; values are generated from CSS. */
export declare function tunedSurfaceRadiusPixels(px: number, role?: "card" | "surface"): number;
/** Cards, context menus, and hover previews share this primitive rung. */
export declare const CONTEXT_SURFACE_RADIUS_CLASS = "rounded-3xl";
export declare const CONTEXT_SURFACE_RADIUS = "var(--radius-3xl)";
export declare const CONTEXT_SURFACE_INNER_RADIUS = "max(0px, calc(var(--radius-3xl) - (var(--spacing) * 1.5)))";
/** Left-rail selection and hover fills retain their frozen navigation alias. */
export declare const RAIL_SURFACE_RADIUS_CLASS = "rounded-[var(--nav-radius-row)]";
export declare const WORKSPACE_MARK_RADIUS_CLASS = "rounded-[var(--nav-radius-row)]";
export declare const WORKSPACE_MARK_RADIUS_PX: 12;

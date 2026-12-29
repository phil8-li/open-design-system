export declare const actionWidth = 144;
export declare const backEdge = 20;
export declare function swipeAxis(dx: number, dy: number): "horizontal" | "vertical" | "pending";
export declare function swipeOffset(open: boolean, dx: number, width: number): number;
export declare function swipeArmed(open: boolean, dx: number, width: number): boolean;
export declare function releaseSwipe(open: boolean, dx: number, width: number, velocity: number, cancelled: boolean): "closed" | "open" | "archive";

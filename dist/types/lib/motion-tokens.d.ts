export type MotionSpringToken = {
    type: "spring";
    visualDuration: number;
    bounce: number;
};
export declare const motionSpring: (response: number, damping: number) => MotionSpringToken;
export declare const motionTokens: {
    readonly crossfade: MotionSpringToken;
    readonly calm: MotionSpringToken;
    readonly snappy: MotionSpringToken;
    readonly navigation: MotionSpringToken;
    readonly fullScreen: MotionSpringToken;
    readonly lively: MotionSpringToken;
    readonly sinkInRecede: MotionSpringToken;
};
export declare const motionEase: {
    readonly reveal: readonly [0.22, 1, 0.36, 1];
    readonly exit: readonly [0.4, 0, 1, 1];
    readonly strongOut: readonly [0.23, 1, 0.32, 1];
    readonly inOut: readonly [0.77, 0, 0.175, 1];
    readonly outGentle: readonly [0.25, 0.46, 0.45, 1];
    readonly emphasized: readonly [0.32, 0.72, 0, 1];
};
export declare const voiceInputMotion: {
    readonly pressScale: 0.96;
    readonly pressSeconds: 0.1;
    readonly waveformSeconds: 0.06;
};
export declare const motionDuration: {
    readonly exit: 0.15;
    readonly reveal: 0.25;
    readonly resize: 0.32;
};
export declare const motionTween: {
    readonly reveal: {
        readonly type: "tween";
        readonly duration: 0.25;
        readonly ease: readonly [0.22, 1, 0.36, 1];
    };
    readonly resize: {
        readonly type: "tween";
        readonly duration: 0.32;
        readonly ease: readonly [0.22, 1, 0.36, 1];
    };
    readonly exit: {
        readonly type: "tween";
        readonly duration: 0.15;
        readonly ease: readonly [0.22, 1, 0.36, 1];
    };
};
/** CSS-only Radix surfaces consume the same bounded timing as React Motion. */
export declare const surfaceMotionStyle: {
    readonly "--surface-reveal-duration": "0.25s";
    readonly "--surface-exit-duration": "0.15s";
    readonly "--surface-reveal-ease": "cubic-bezier(0.22,1,0.36,1)";
};
export type SquircleRevealParams = {
    enterScale?: number;
    exitScale?: number;
    duration?: number;
    exitDuration?: number;
    delay?: number;
    opacityDuration?: number;
};
export declare const SQUIRCLE_REVEAL_DEFAULTS: {
    enterScale: number;
    exitScale: number;
    duration: 0.25;
    exitDuration: 0.15;
    delay: number;
    opacityDuration: number;
};
export declare const makeSquircleRevealVariants: (params?: SquircleRevealParams) => {
    readonly enter: {
        readonly opacity: 0;
        readonly scale: number;
    };
    readonly center: {
        readonly opacity: 1;
        readonly scale: 1;
        readonly transition: {
            readonly delay: number;
            readonly duration: number;
            readonly ease: readonly [0.22, 1, 0.36, 1];
            readonly opacity: {
                readonly delay: number;
                readonly duration: number;
            };
        };
    };
    readonly exit: {
        readonly opacity: 0;
        readonly scale: number;
        readonly transition: {
            readonly duration: number;
            readonly ease: readonly [0.4, 0, 1, 1];
        };
    };
};
export declare const squircleSurfaceRevealVariants: {
    readonly enter: {
        readonly opacity: 0;
        readonly scale: number;
    };
    readonly center: {
        readonly opacity: 1;
        readonly scale: 1;
        readonly transition: {
            readonly delay: number;
            readonly duration: number;
            readonly ease: readonly [0.22, 1, 0.36, 1];
            readonly opacity: {
                readonly delay: number;
                readonly duration: number;
            };
        };
    };
    readonly exit: {
        readonly opacity: 0;
        readonly scale: number;
        readonly transition: {
            readonly duration: number;
            readonly ease: readonly [0.4, 0, 1, 1];
        };
    };
};
export declare const sharedElementIds: {
    eyebrow: (id: string) => string;
    body: (id: string) => string;
    chart: (id: string) => string;
    automation: (id: string) => string;
    task: (id: string) => string;
    contextCard: (id: string) => string;
};

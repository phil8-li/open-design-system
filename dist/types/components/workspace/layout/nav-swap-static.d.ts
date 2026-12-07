import * as React from "react";
export declare function NavSwapStaticProvider({ nonce, children, }: {
    nonce: number;
    children: React.ReactNode;
}): React.JSX.Element;
export declare function useNavSwapStatic(): boolean;
export declare function useNavSwapTransition<T extends object>(transition: T): {
    readonly duration: 0;
} | T;
export declare function useNavSwapStaticOnMount(): boolean;

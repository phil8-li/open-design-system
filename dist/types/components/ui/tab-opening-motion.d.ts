import * as React from "react";
/** Correct the full-width track's clipped reveal offset without changing size. */
export declare function tabOpeningDestination(box: {
    left: number;
    top: number;
    width: number;
    height: number;
}, trackRight: number, clipRight: number): {
    left: number;
    top: number;
    width: number;
    height: number;
};
/** Capture before React removes an opening shortcut, including panel-toggle
 * opens. Closing only mounts a fading source; it never captures a tab. */
export declare class TabOpeningSource extends React.Component<{
    id: string;
    visible: boolean;
    children: React.ReactNode;
}> {
    private node;
    getSnapshotBeforeUpdate(previous: Readonly<typeof this.props>): null;
    componentDidUpdate(): void;
    render(): React.JSX.Element | null;
}
/** The inert opening copy lives outside the resizing panel's clip. Sample the
 * live destination throughout travel so panel expansion, resizing and a newly
 * appended tab cannot make the icon land at yesterday's coordinates. The real
 * tab stays mounted and keyboard-operable. Reorder keeps its own transforms. */
export declare function useTabOpeningMotion(panel: React.RefObject<HTMLElement | null>, open: boolean, signature: string): void;

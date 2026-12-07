import { DragControls } from "motion/react";
/** Every Motion drag uses explicit activation. Keep the actual DragControls
 * instance (including subscribe/cancel/stop), so Motion owns movement and drop. */
declare class PressDragControls extends DragControls {
    private disposePress;
    start(...[event, options]: Parameters<DragControls["start"]>): void;
    cancel(): void;
    stop(): void;
}
export declare function usePressDragControls(): PressDragControls;
export {};

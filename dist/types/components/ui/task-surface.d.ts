import * as React from "react";
import { type Placeholder } from "../loading.js";
import type { TaskState, TaskStore } from "./task-store.js";
export * from "./task-store.js";
/** Reads one task. The component renders again only when this task changes. */
export declare function useTask(store: TaskStore, id: string): TaskState;
export type TaskLabels = {
    loading: string;
    /** Loading while earlier content stays on screen. */
    updating: string;
    pending: string;
    streaming: string;
    done: string;
    empty: string;
    partial: string;
    interrupted: string;
    /** Interrupted while the content on screen is optimistic. */
    unconfirmed: string;
    cancelled: string;
    /** Used when the task has no error message. */
    failed: string;
    stop: string;
    resume: string;
    retry: string;
    /** The accessible name of the button, so that each task has its own. */
    action: (action: string, task: string) => string;
    /** What a screen reader hears, because it does not say which task spoke. */
    announcement: (status: string, task: string) => string;
    /** `progress` goes from 0 to 1. */
    progress: (progress: number) => string;
};
export type TaskSurfaceProps = Omit<React.ComponentProps<"div">, "children" | "role"> & {
    /** The state to show, from `useTask` or `reduceTask`. */
    task: TaskState;
    /** Names the task, for example "Quarterly report". */
    label: string;
    /** The content. The app owns it and keeps it through every phase. */
    children?: React.ReactNode;
    /** Replaces the default lines while the first content loads. */
    placeholder?: Placeholder;
    /** Number of items expected on the first read. Unknown draws one. */
    placeholderCount?: number;
    /** Shown when the task is done and has no content. */
    empty?: React.ReactNode;
    /** Stops the button. The content stays readable. */
    disabled?: boolean;
    /** Marks this task as the current one. */
    selected?: boolean;
    /** Makes Stop possible while the task runs. */
    onCancel?: () => void;
    /** Makes Try again possible after a failure, an interruption, a stop or a partial result. */
    onRetry?: () => void;
    /** Makes Continue possible when the task has a cursor. */
    onResume?: () => void;
    /** Replaces any of the texts, for translation or for better words. */
    labels?: Partial<TaskLabels>;
};
/** Shows one task: its content, its status and the one action that makes sense now. */
export declare function TaskSurface({ task, label, children, placeholder, placeholderCount, empty, disabled, selected, onCancel, onRetry, onResume, labels: customLabels, className, ...props }: TaskSurfaceProps): React.JSX.Element;

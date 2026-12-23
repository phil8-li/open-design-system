import type { TaskContent, TaskEvent, TaskState } from "./task-state.js";
export * from "./task-state.js";
type StartOptions = {
    mode?: "load" | "submit" | "resume";
    optimistic?: boolean;
};
/** One attempt. Every call returns false when this run is no longer the current one. */
export type TaskRun = Readonly<{
    id: string;
    attempt: number;
    /** Aborts when the task is stopped, started again, reset or removed. */
    signal: AbortSignal;
    /** A duplicate or late chunk changes nothing, and still returns true. */
    emit(event: Extract<TaskEvent, {
        type: "chunk" | "progress";
    }>): boolean;
    done(content?: TaskContent): boolean;
    interrupt(code?: string): boolean;
    fail(code: string, options?: {
        message?: string;
        recoverable?: boolean;
    }): boolean;
}>;
type TaskRecord = Readonly<Pick<TaskState, "id" | "phase" | "attempt" | "content" | "confirmed" | "optimistic" | "recoverable" | "cursor"> & {
    errorCode: string | null;
}>;
/** Plain JSON. It holds no content and no error message. */
export type TaskSnapshot = Readonly<{
    version: 1;
    tasks: readonly TaskRecord[];
}>;
export type TaskStore = {
    start(id: string, options?: StartOptions): TaskRun;
    /** Returns false when the task is not running. */
    cancel(id: string): boolean;
    reset(id: string): void;
    remove(id: string): void;
    get(id: string): TaskState | undefined;
    /** The same array until a task is added or removed. */
    ids(): readonly string[];
    subscribe(id: string, listener: () => void): () => void;
    subscribeIds(listener: () => void): () => void;
    snapshot(): TaskSnapshot;
    /** Changes nothing when it throws. A task that already exists is skipped. */
    restore(data: unknown): {
        restored: string[];
        skipped: string[];
    };
};
export type TaskErrorCode = "ODS_TASK_LIMIT" | "ODS_TASK_VERSION" | "ODS_TASK_SNAPSHOT" | "ODS_TASK_ID";
export declare class TaskError extends Error {
    readonly code: TaskErrorCode;
    constructor(code: TaskErrorCode, message: string);
}
export declare function createTaskStore({ maxTasks, schedule, }?: {
    /** The most tasks that the store holds. The default is 500. */
    maxTasks?: number;
    /** Runs `flush` later. The default is the next frame, or a microtask without frames. */
    schedule?: (flush: () => void) => void;
}): TaskStore;

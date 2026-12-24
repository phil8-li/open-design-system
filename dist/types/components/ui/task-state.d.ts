export type TaskPhase = "idle" | "loading" | "pending" | "streaming" | "done" | "interrupted" | "failed" | "cancelled";
/** What the reader can see now. */
export type TaskContent = "none" | "partial" | "complete";
export type TaskState = Readonly<{
    id: string;
    phase: TaskPhase;
    /** Goes up by one for each start, and stays at Number.MAX_SAFE_INTEGER. */
    attempt: number;
    /** The last chunk of this attempt. 0 means that none arrived. */
    seq: number;
    content: TaskContent;
    /** The content to go back to. It differs from `content` only while `optimistic` is true. */
    confirmed: TaskContent;
    /** The reader sees a result that nobody confirmed yet. */
    optimistic: boolean;
    /** Another attempt can finish this task. */
    recoverable: boolean;
    /** The last reported share of the work, 0 to 1. null means unknown. */
    progress: number | null;
    /** Where the transport can continue. The value is opaque here. */
    cursor: string | null;
    error: Readonly<{
        code: string;
        message?: string;
    }> | null;
}>;
export type TaskEvent = 
/** `load` reads, `submit` sends, `resume` continues from the cursor. */
{
    type: "start";
    mode?: "load" | "submit" | "resume";
    optimistic?: boolean;
}
/** `seq` counts from 1 in each attempt. */
 | {
    type: "chunk";
    seq: number;
    cursor?: string;
    progress?: number;
} | {
    type: "progress";
    progress: number | null;
}
/** `none` is an empty result. `partial` means that parts are missing. Anything else counts as `complete`. */
 | {
    type: "done";
    content?: TaskContent;
} | {
    type: "interrupt";
    code?: string;
} | {
    type: "fail";
    code: string;
    message?: string;
    recoverable?: boolean;
} | {
    type: "cancel";
} | {
    type: "reset";
};
export type TaskFlags = {
    loading: boolean;
    empty: boolean;
    error: boolean;
    pending: boolean;
    optimistic: boolean;
    streaming: boolean;
    interrupted: boolean;
    recoverable: boolean;
    partial: boolean;
    /** Work is running: loading, pending or streaming. */
    busy: boolean;
};
/** The phases that each event can lead to. An event that is absent here changes nothing. */
export declare const TASK_TRANSITIONS: Readonly<Record<TaskPhase, Partial<Record<TaskEvent["type"], readonly TaskPhase[]>>>>;
export declare function idleTask(id: string): TaskState;
/** Returns the same object when the event changes nothing. */
export declare function reduceTask(state: TaskState, event: TaskEvent): TaskState;
export declare function describeTask(state: TaskState): TaskFlags;

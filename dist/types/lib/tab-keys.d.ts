import type { KeyboardEvent } from "react";
/** The tab that Left, Right, Home or End moves to, or -1 for any other key.
 * Left and Right follow the reading direction and wrap at the ends. */
export declare function nextTabIndex(event: KeyboardEvent, index: number, count: number): number;
/** 1 when an arrow key points to the next tab, -1 to the previous one, else 0. */
export declare function tabStep(event: KeyboardEvent): 0 | 1 | -1;

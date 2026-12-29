import * as React from "react";
type Field = HTMLInputElement | HTMLTextAreaElement;
export type MobileTextFieldProps = {
    id?: string;
    name?: string;
    label: string;
    hideLabel?: boolean;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    multiline?: boolean;
    rows?: number;
    autoComplete?: string;
    inputMode?: React.HTMLAttributes<Field>["inputMode"];
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    clearable?: boolean;
    clearLabel?: string;
    hint?: string;
    error?: string;
    status?: string;
    /** Single-line search. Filter on committed text, even with a controlled value. */
    onSearch?: (query: string) => void;
    onValueChange?: (value: string) => void;
    /** Enter in a single-line field; Ctrl/Command+Enter in a multi-line field. */
    onSubmit?: (value: string) => void;
    inputRef?: React.RefObject<Field | null>;
};
export declare function MobileTextField({ id, label, hideLabel, value, defaultValue, multiline, rows, clearable, clearLabel, hint, error, status, onValueChange, onSearch, onSubmit, inputRef, ...props }: MobileTextFieldProps): React.JSX.Element;
declare const commands: {
    readonly caret: readonly ["insert", "textStyle", "todo", "comment", "undo", "indent", "outdent"];
    readonly selection: readonly ["toggleBold", "toggleItalic", "toggleUnderline", "toggleStrikethrough", "toggleCode", "link", "comment"];
};
export type MobileEditorCommand = (typeof commands)[keyof typeof commands][number];
export type MobileEditorToolbarProps = {
    label: string;
    mode: keyof typeof commands;
    /** Supply in React to restore the selection and blur the editor on Hide. */
    editorRef?: React.RefObject<HTMLElement | null>;
    onCommand: (command: MobileEditorCommand) => void;
    labels?: Partial<Record<MobileEditorCommand | "hide", string>>;
    disabled?: readonly MobileEditorCommand[];
    pressed?: readonly MobileEditorCommand[];
    onHideKeyboard?: () => void;
};
export declare function MobileEditorToolbar({ label, mode, editorRef, onCommand, labels, disabled, pressed, onHideKeyboard, }: MobileEditorToolbarProps): React.JSX.Element;
export {};

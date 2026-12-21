export type DevicePosture = "iphone-18-pro" | "duo-closed" | "duo-open" | "desktop";
export declare function isDevicePosture(value: string | null | undefined): value is DevicePosture;
export declare function detectDevicePosture(): DevicePosture;

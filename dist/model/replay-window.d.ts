/** Internal boundary shared by replay and data owners added during an active replay. */
interface ReplayWindow {
    time: number;
    forming: boolean;
    asOf?: number;
}
export declare function replayWindow(chart: object): ReplayWindow | undefined;
/** True while replay owns this chart, including when its playback clock is paused. */
export declare function isReplaying(chart: object): boolean;
export declare function setReplayWindow(chart: object, window?: ReplayWindow): void;
export declare function observeReplayWindow(chart: object, callback: () => void): () => void;
export {};

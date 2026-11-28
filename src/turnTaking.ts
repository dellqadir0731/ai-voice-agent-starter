// Turn-taking gate for a real-time voice agent.
//
// The hard problem: while the agent is speaking, its own voice leaks back through
// the caller's line. A naive VAD treats that as the caller talking and the agent
// interrupts itself forever. This gate only re-opens the mic on a *confirmed*
// barge-in: sustained speech, over an adaptive noise floor, for a minimum time.

export interface TurnConfig {
  /** ms of sustained speech required to count as a real interruption */
  bargeInMs: number;
  /** how far above the rolling noise floor speech must be (0..1) */
  floorMargin: number;
}

const DEFAULTS: TurnConfig = { bargeInMs: 320, floorMargin: 0.12 };

export type AgentState = "listening" | "speaking";

export class TurnTaker {
  private state: AgentState = "listening";
  private floor = 0;              // rolling noise floor (EMA of energy)
  private voiceStart: number | null = null;

  constructor(private cfg: TurnConfig = DEFAULTS) {}

  /** Call when the agent starts/stops its own TTS playback. */
  setSpeaking(speaking: boolean) {
    this.state = speaking ? "speaking" : "listening";
    this.voiceStart = null;
  }

  /**
   * Feed one audio frame's energy (0..1) and the current time (ms).
   * Returns true exactly once, when a confirmed barge-in should stop the agent.
   */
  onFrame(energy: number, now: number): boolean {
    // Adapt the floor only while we believe it is background noise.
    const isVoice = energy > this.floor + this.cfg.floorMargin;
    if (!isVoice) {
      this.floor = this.floor * 0.95 + energy * 0.05; // slow EMA
      this.voiceStart = null;
      return false;
    }

    // While the agent is listening, voice is just the caller's turn — no barge-in.
    if (this.state === "listening") return false;

    // Agent is speaking and we hear sustained voice: measure how long.
    if (this.voiceStart === null) this.voiceStart = now;
    if (now - this.voiceStart >= this.cfg.bargeInMs) {
      this.voiceStart = null;
      return true; // confirmed barge-in → caller is interrupting, stop talking
    }
    return false;
  }
}

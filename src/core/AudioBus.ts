/**
 * AudioBus.ts —— WebAudio 程序化音效总线：三档信号（拒绝／未定／收敛）各一支，另加记录、翻页、开门与"无法识别"。
 * 全部音色由振荡器与噪声缓冲实时合成，不加载任何音频文件。
 */

export type SoundCue =
  | 'reject'
  | 'undecided'
  | 'converge'
  | 'unrecognizable'
  | 'record'
  | 'page'
  | 'door';

export class AudioBus {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  /** 浏览器要求用户手势后才能出声：首次点击或按键时调用 */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.noiseBuffer = this.buildNoise(ctx);
    this.startAmbience(ctx, master);
  }

  play(cue: SoundCue): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    switch (cue) {
      case 'reject':
        // 硬、短、被顶回
        this.tone(ctx, master, 82, 0.24, 'sine', 0.5, t);
        this.tone(ctx, master, 60, 0.3, 'sine', 0.3, t + 0.01);
        this.noise(ctx, master, 0.07, 240, 0.12, t);
        break;
      case 'undecided':
        // 软、悬、可继续
        this.tone(ctx, master, 392, 0.18, 'sine', 0.1, t);
        this.tone(ctx, master, 523.25, 0.26, 'sine', 0.045, t + 0.05);
        break;
      case 'converge':
        // 渐进、连续、有累积
        this.tone(ctx, master, 293.66, 0.5, 'sine', 0.1, t);
        this.tone(ctx, master, 440, 0.55, 'sine', 0.09, t + 0.12);
        this.tone(ctx, master, 587.33, 0.9, 'sine', 0.08, t + 0.26);
        this.tone(ctx, master, 146.83, 1.4, 'triangle', 0.055, t);
        this.noise(ctx, master, 0.9, 620, 0.03, t + 0.1);
        break;
      case 'unrecognizable':
        // 仪器自认失败：两次带失谐的短促报错
        this.tone(ctx, master, 152, 0.1, 'square', 0.07, t);
        this.tone(ctx, master, 141, 0.1, 'square', 0.07, t + 0.12);
        this.noise(ctx, master, 0.13, 1100, 0.05, t + 0.02);
        break;
      case 'record':
        this.noise(ctx, master, 0.05, 3200, 0.09, t);
        this.tone(ctx, master, 1180, 0.04, 'sine', 0.04, t);
        break;
      case 'page':
        this.noise(ctx, master, 0.16, 1500, 0.07, t);
        break;
      case 'door':
        this.tone(ctx, master, 68, 0.42, 'sine', 0.24, t);
        this.noise(ctx, master, 0.18, 420, 0.045, t);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    when: number,
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), when + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(env);
    env.connect(out);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private noise(
    ctx: AudioContext,
    out: GainNode,
    dur: number,
    cutoff: number,
    gain: number,
    when: number,
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, when);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), when + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    src.start(when);
    src.stop(when + dur + 0.02);
  }

  private buildNoise(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** 档案馆底噪：极轻的低频驻波 + 过滤后的房间噪声 */
  private startAmbience(ctx: AudioContext, master: GainNode): void {
    const drone = ctx.createGain();
    drone.gain.value = 0.02;
    drone.connect(master);
    for (const f of [55, 82.5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(drone);
      osc.start();
    }
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const gain = ctx.createGain();
    gain.gain.value = 0.014;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }
}

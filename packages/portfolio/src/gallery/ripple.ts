import { LinearInterpolant, MathUtils, type AnimationClip } from "three";

// A linear spring system lets us sum impulse responses. Use the GLB's baked
// weight tracks as the three basis responses, so a new tap can overlap a wave
// that's already travelling. No per-frame mesh or solver allocations.
export function createRipple(clips: AnimationClip[], weights: number[]) {
  const responses = ["Snout", "Belly", "Tail"].map((name) => {
    const [track] = clips.find((clip) => clip.name === name).tracks;
    return new LinearInterpolant(track.times, track.values, weights.length);
  });
  const duration = clips[0].duration;
  const impulses: { age: number; strength: number[] }[] = [];

  function reset() {
    impulses.length = 0;
    weights.fill(0);
  }
  function hit(x: number) {
    // Centers of the three impact zones along the shark's local X axis.
    const u = MathUtils.clamp((x - 0.104) / (x < 0.104 ? 1.284 : 1.286), -1, 1);
    if (impulses.length === 4) impulses.shift();
    impulses.push({ age: 0, strength: [Math.max(0, -u), 1 - Math.abs(u), Math.max(0, u)] });
  }
  function advance(seconds: number) {
    weights.fill(0);
    for (const pulse of impulses) {
      pulse.age += seconds;
      for (let j = 0; j < responses.length; j++) {
        if (!pulse.strength[j]) continue;
        const values = responses[j].evaluate(pulse.age);
        for (let k = 0; k < weights.length; k++) weights[k] += values[k] * pulse.strength[j];
      }
    }
    // Bound rapid repeated impacts to the range of the sculpted changes.
    let peak = 1.03;
    for (const w of weights) peak = Math.max(peak, Math.abs(w));
    if (peak > 1.03) {
      for (let k = 0; k < weights.length; k++) weights[k] *= 1.03 / peak;
    }
    while (impulses[0]?.age >= duration) impulses.shift();
    return impulses.length > 0;
  }
  return { reset, hit, advance };
}

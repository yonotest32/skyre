window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuf = null;
      this.master = null;
      this.droneChannels = [];
      this.vehicleEngine = null;
      this.enabled = false;
      this.volume = 1;
      this.reloadAudioFailed = false;
      this.reloadAudio = new Audio();
      this.reloadAudio.preload = 'auto';
      this.reloadAudio.addEventListener('error', () => {
        this.reloadAudioFailed = true;
        console.error('Unable to load reload audio:', this.reloadAudio.currentSrc);
      });
      this.zrkAudioFailed = false;
      this.zrkAudio = new Audio();
      this.zrkAudio.preload = 'auto';
      this.zrkAudio.addEventListener('error', () => {
        this.zrkAudioFailed = true;
        console.error('Unable to load ZRK launch audio:', this.zrkAudio.currentSrc);
      });
      this.zrkLockAudioFailed = false;
      this.zrkLockAudio = new Audio();
      this.zrkLockAudio.preload = 'auto';
      this.zrkLockAudio.loop = false;
      this.zrkLockPulseTimer = null;
      this.zrkLockPulseActive = false;
      this.zrkLockPulseAudio = null;
      this.zrkLockAudio.addEventListener('error', () => {
        this.zrkLockAudioFailed = true;
        console.error('Unable to load ZRK lock audio:', this.zrkLockAudio.currentSrc);
      });
      this.explosionBuffer = null;
      this.explosionAudioLoadStarted = false;
    }

    init() {
      if (!this.reloadAudio.src) this.reloadAudio.src = encodeURI('звук перезарядки.mp3');
      if (!this.zrkAudio.src) this.zrkAudio.src = 'zrk.mp3?v=20261217-1334';
      if (!this.zrkLockAudio.src) this.zrkLockAudio.src = 'zahvat.mp3?v=20261217-1342';
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.setVolume(PVO.profile.settings.volume / 100);
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = PVO.profile.settings.volume / 100;
      this.setVolume(PVO.profile.settings.volume / 100);
      this.master.connect(this.ctx.destination);

      const sr = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, sr * 2.5, sr);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 115;

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'square';
        osc2.frequency.value = 57.5;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 380;
        filter.Q.value = 2.2;

        const gain = this.ctx.createGain();
        gain.gain.value = 0.0001;

        const panner = this.ctx.createStereoPanner();
        panner.pan.value = 0;

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(panner);
        panner.connect(this.master);

        osc.start();
        osc2.start();
        this.droneChannels.push({ osc, osc2, filter, gain, panner });
      }

      const engineOsc = this.ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 42;
      const engineOvertone = this.ctx.createOscillator();
      engineOvertone.type = 'square';
      engineOvertone.frequency.value = 84;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 210;
      engineFilter.Q.value = 0.7;
      const engineGain = this.ctx.createGain();
      engineGain.gain.value = 0.0001;
      engineOsc.connect(engineFilter);
      engineOvertone.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(this.master);
      engineOsc.start();
      engineOvertone.start();
      this.vehicleEngine = {
        oscillator: engineOsc,
        overtone: engineOvertone,
        filter: engineFilter,
        gain: engineGain
      };

      this.enabled = true;
      this.loadExplosionAudio();
    }

    async loadExplosionAudio() {
      if (this.explosionAudioLoadStarted) return;
      this.explosionAudioLoadStarted = true;
      try {
        const response = await fetch(encodeURI('звук взрыва.mp3') + '?v=3', { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        this.explosionBuffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      } catch (error) {
        console.error('Unable to load explosion audio; using synthesized fallback:', error);
      }
    }

    setVolume(v) {
      const volume = Math.max(0, Math.min(1, v));
      this.volume = volume;
      if (this.master) this.master.gain.value = volume;
      this.reloadAudio.volume = volume;
      this.zrkAudio.volume = volume;
      this.zrkLockAudio.volume = volume;
    }

    stopAll() {
      this.stopZRKLock();
      [this.reloadAudio, this.zrkAudio, this.zrkLockAudio].forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
      });
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.droneChannels.forEach(channel => {
          channel.gain.gain.setTargetAtTime(0.0001, now, 0.02);
        });
        if (this.vehicleEngine) {
          this.vehicleEngine.gain.gain.setTargetAtTime(0.0001, now, 0.02);
        }
        if (this.master) this.master.gain.setTargetAtTime(0.0001, now, 0.02);
      }
    }

    updateVehicleEngine(isRunning, speed) {
      if (!this.enabled || !this.ctx || !this.vehicleEngine) return;
      const now = this.ctx.currentTime;
      const speedRatio = THREE.MathUtils.clamp(Math.abs(speed) / 17, 0, 1);
      const baseFrequency = 42 + speedRatio * 34;
      this.vehicleEngine.oscillator.frequency.setTargetAtTime(baseFrequency, now, 0.12);
      this.vehicleEngine.overtone.frequency.setTargetAtTime(baseFrequency * 2, now, 0.12);
      this.vehicleEngine.filter.frequency.setTargetAtTime(210 + speedRatio * 320, now, 0.14);
      const gain = isRunning ? 0.035 + speedRatio * 0.025 : 0.0001;
      this.vehicleEngine.gain.gain.setTargetAtTime(gain, now, 0.14);
    }

    playShot(barrelIdx) {
      if (!this.enabled) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + (barrelIdx ? 75 : -55) + Math.random() * 130, now);
      bp.Q.value = 0.85;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.42, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      src.connect(bp); bp.connect(ng); ng.connect(this.master);
      src.start(now, Math.random() * 1.2, 0.14);

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(155 + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.54, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(og); og.connect(this.master);
      osc.start(now); osc.stop(now + 0.13);
    }

    playBrowningShot() {
      if (!this.enabled || this.volume === 0) return;
      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.13);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.24));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(200, now + 0.12);
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.30, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.master);
      noise.start(now);

      const oscillator = this.ctx.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(118, now);
      oscillator.frequency.exponentialRampToValueAtTime(32, now + 0.10);
      const oscillatorGain = this.ctx.createGain();
      oscillatorGain.gain.setValueAtTime(0.38, now);
      oscillatorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      oscillator.connect(oscillatorGain);
      oscillatorGain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + 0.11);
    }

    playZu23Shot() {
      if (!this.enabled || !this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const duration = 0.22;
      const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.55);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + duration);
      filter.Q.value = 0.65;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(filter).connect(gain).connect(this.master);
      noise.start(now);

      const thump = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(115, now);
      thump.frequency.exponentialRampToValueAtTime(36, now + 0.12);
      thumpGain.gain.setValueAtTime(0.42, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thump.connect(thumpGain).connect(this.master);
      thump.start(now);
      thump.stop(now + 0.15);
    }

    playZRKLaunch() {
      if (!this.enabled || this.volume === 0 || this.zrkAudioFailed) return;
      const audio = this.zrkAudio.cloneNode();
      audio.volume = this.volume;
      const playback = audio.play();
      if (playback) playback.catch(error => {
        console.error('Unable to play ZRK launch audio:', error);
      });
    }

    playStrelaLaunch() {
      if (!this.enabled || this.volume === 0 || !this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const duration = 1.6;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + duration);
      filter.Q.value = 0.7;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      noise.start(now, Math.random() * 0.5, duration);

      const thump = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(125, now);
      thump.frequency.exponentialRampToValueAtTime(34, now + 0.25);
      thumpGain.gain.setValueAtTime(0.45, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      thump.connect(thumpGain);
      thumpGain.connect(this.master);
      thump.start(now);
      thump.stop(now + 0.29);
    }

    playZRKLock() {
      if (!this.enabled || this.volume === 0 || this.zrkLockAudioFailed) return;
      if (!this.zrkLockPulseActive) {
        this.zrkLockPulseActive = true;
        const pulse = () => {
          if (!this.zrkLockPulseActive) return;
          if (this.zrkLockPulseAudio) {
            this.zrkLockPulseAudio.pause();
            this.zrkLockPulseAudio.currentTime = 0;
          }
          const audio = this.zrkLockAudio.cloneNode();
          this.zrkLockPulseAudio = audio;
          audio.loop = false;
          audio.volume = this.volume;
          audio.currentTime = 0;
          const playback = audio.play();
          if (playback) playback.catch(error => {
            if (error.name !== 'AbortError') {
              this.zrkLockAudioFailed = true;
              console.error('Unable to play ZRK lock audio:', error);
            }
          });
        };
        pulse();
        this.zrkLockPulseTimer = window.setInterval(pulse, 1000);
      }
    }

    stopZRKLock() {
      if (this.zrkLockPulseTimer !== null) {
        window.clearInterval(this.zrkLockPulseTimer);
        this.zrkLockPulseTimer = null;
      }
      this.zrkLockPulseActive = false;
      if (this.zrkLockPulseAudio) {
        this.zrkLockPulseAudio.pause();
        this.zrkLockPulseAudio.currentTime = 0;
        this.zrkLockPulseAudio = null;
      }
      this.zrkLockAudio.pause();
      this.zrkLockAudio.currentTime = 0;
    }

    playHit(isKill) {
      if (!this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isKill ? 920 : 1450, now);
      osc.frequency.exponentialRampToValueAtTime(isKill ? 480 : 900, now + 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(isKill ? 0.18 : 0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 0.08);
    }

    playVipPurchase() {
      if (!this.enabled || this.volume === 0 || !this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        const start = now + index * 0.11;
        const oscillator = this.ctx.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
        oscillator.connect(gain);
        gain.connect(this.master);
        oscillator.start(start);
        oscillator.stop(start + 0.43);
      });
    }

    playExplosion(distance) {
      if (!this.enabled || this.volume === 0) return;
      const delay = Math.min(650, distance / 460 * 1000);
      const attenuation = Math.max(0.24, Math.min(1, 310 / (distance + 80)));

      window.setTimeout(() => {
        if (this.explosionBuffer) {
          const source = this.ctx.createBufferSource();
          const gain = this.ctx.createGain();
          source.buffer = this.explosionBuffer;
          gain.gain.value = attenuation;
          source.connect(gain);
          gain.connect(this.master);
          source.start();
          return;
        }

        const now = this.ctx.currentTime;
        const source = this.ctx.createBufferSource();
        const filter = this.ctx.createBiquadFilter();
        const noiseGain = this.ctx.createGain();
        source.buffer = this.noiseBuf;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1500, now);
        filter.frequency.exponentialRampToValueAtTime(110, now + 0.85);
        noiseGain.gain.setValueAtTime(0.72 * attenuation, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        source.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.master);
        source.start(now, Math.random(), 0.9);

        const rumble = this.ctx.createOscillator();
        const rumbleGain = this.ctx.createGain();
        rumble.type = 'sine';
        rumble.frequency.setValueAtTime(92, now);
        rumble.frequency.exponentialRampToValueAtTime(28, now + 0.7);
        rumbleGain.gain.setValueAtTime(0.5 * attenuation, now);
        rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        rumble.connect(rumbleGain);
        rumbleGain.connect(this.master);
        rumble.start(now);
        rumble.stop(now + 0.76);
      }, delay);
    }

    playReloadCool() {
      if (!this.enabled || this.reloadAudioFailed) return;
      this.reloadAudio.pause();
      this.reloadAudio.currentTime = 0;
      const playback = this.reloadAudio.play();
      if (playback) playback.catch(error => {
        this.reloadAudioFailed = true;
        console.error('Unable to play reload audio:', error);
      });
    }

    updateDrones(drones, listenerPos, listenerRight, isPaused) {
      if (!this.enabled) return;
      const now = this.ctx.currentTime;
      if (isPaused) {
        for (const ch of this.droneChannels) ch.gain.gain.setTargetAtTime(0.0001, now, 0.08);
        return;
      }

      const active = drones
        .filter(d => d.alive && !d.dying)
        .map(d => ({ d, dist: d.pos.distanceTo(listenerPos) }))
        .sort((a, b) => a.dist - b.dist);

      for (let i = 0; i < this.droneChannels.length; i++) {
        const ch = this.droneChannels[i];
        if (i < active.length && active[i].dist < 620) {
          const { d, dist } = active[i];
          const toDrone = d.pos.clone().sub(listenerPos).normalize();
          const radialVel = d.vel.dot(toDrone);
          const speedOfSound = 340;
          const doppler = THREE.MathUtils.clamp(speedOfSound / (speedOfSound + radialVel), 0.72, 1.38);

          const baseFreq = (118 + (d.id % 5) * 4.5) * doppler;
          ch.osc.frequency.setTargetAtTime(baseFreq, now, 0.06);
          ch.osc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
          ch.filter.frequency.setTargetAtTime(320 + (1 - Math.min(1, dist / 600)) * 550, now, 0.08);

          const vol = Math.pow(Math.max(0, 1 - dist / 620), 2.1) * 0.14;
          ch.gain.gain.setTargetAtTime(Math.max(0.0001, vol), now, 0.08);

          const pan = THREE.MathUtils.clamp(toDrone.dot(listenerRight), -0.95, 0.95);
          ch.panner.pan.setTargetAtTime(pan, now, 0.06);
        } else {
          ch.gain.gain.setTargetAtTime(0.0001, now, 0.12);
        }
      }
    }
  }

  PVO.sound = new SoundEngine();
})(window.PVO);

// The coach's voice, for the tutorial and the "What now?" hints: the browser's own speech, with the words always on screen too. A
// man's or a woman's voice, as on the desktop (godot/scripts/crew_voice.gd), or off; voices on the device are preferred to online
// ones. It stops when the page is hidden or left, and when GamePix pauses the game (Game.tsx). The same file in both farming sims.

export type VoiceChoice = 'male' | 'female' | 'on' | 'off';

const STORAGE_KEY = 'farm-coach-voice';
const PREVIEW = 'Hello, I am your coach. Let us grow some food.';

// the desktop game's lists of voice names
const FEMALE_NAMES = new Set(['zira', 'hazel', 'susan', 'linda', 'heather', 'catherine', 'aria', 'jenny', 'samantha', 'victoria', 'karen',
  'moira', 'tessa', 'fiona', 'allison', 'ava', 'kathy', 'nicky', 'veena', 'serena', 'sandy', 'shelley', 'flo', 'joanna', 'salli',
  'kimberly', 'kendra', 'ivy', 'amy', 'emma', 'nicole', 'olivia', 'libby', 'sonia', 'natasha', 'clara', 'mia', 'eva', 'elsa', 'ana',
  'bella', 'zoe']);
const MALE_NAMES = new Set(['david', 'mark', 'george', 'richard', 'james', 'ravi', 'sean', 'guy', 'ryan', 'alex', 'daniel', 'fred', 'tom',
  'aaron', 'arthur', 'gordon', 'lee', 'oliver', 'rishi', 'reed', 'eddy', 'ralph', 'albert', 'bruce', 'junior', 'joey', 'justin',
  'matthew', 'brian', 'russell', 'geraint', 'liam', 'thomas', 'william', 'mitchell', 'christopher', 'eric', 'kevin', 'roger', 'evan']);

// "male", "female" or "" for a voice name such as "Microsoft Zira - English (United States)"
export function classifyVoice(name: string): 'male' | 'female' | '' {
  const words = name.toLowerCase().match(/[a-z0-9+]+/g) ?? [];
  if (words.some((w) => w === 'woman' || w.startsWith('female'))) return 'female';
  if (words.some((w) => w === 'man' || w.startsWith('male'))) return 'male';
  for (const word of words) {
    if (FEMALE_NAMES.has(word)) return 'female';
    if (MALE_NAMES.has(word)) return 'male';
    if (/\+f\d+$/.test(word)) return 'female'; // espeak variants: "en+f3"
    if (/\+m\d+$/.test(word)) return 'male';
  }
  return '';
}

export interface VoiceLike {
  name: string;
  lang: string;
  localService: boolean;
}

// the best English voice of each kind: on the device first, then American, then British English
export function pickVoices<V extends VoiceLike>(voices: V[]): Partial<Record<'male' | 'female' | 'on', V>> {
  const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const rank = (v: V) => (v.localService ? 0 : 10) + (/^en[-_]us/i.test(v.lang) ? 0 : /^en[-_]gb/i.test(v.lang) ? 1 : 2);
  const ordered = [...english].sort((a, b) => rank(a) - rank(b));
  const picked: Partial<Record<'male' | 'female' | 'on', V>> = {};
  for (const voice of ordered) {
    const kind = classifyVoice(voice.name);
    if (kind && !picked[kind]) picked[kind] = voice;
  }
  if (!picked.male && !picked.female && ordered[0]) picked.on = ordered[0];
  return picked;
}

const now = () => performance.now() / 1000;

class CoachVoice {
  private voices: Partial<Record<'male' | 'female' | 'on', SpeechSynthesisVoice>> = {};
  private wanted: VoiceChoice | null = null;
  private utterances: SpeechSynthesisUtterance[] = []; // kept, or some browsers drop them while they speak
  private readUntil = 0; // the words need at least this long on screen
  private speakUntil = 0; // the longest speech is waited for, in case a browser never says it has finished
  private startedAt = 0;
  private started = false;
  private readonly listeners = new Set<() => void>();
  private snapshot: { choice: VoiceChoice; options: VoiceChoice[] } = { choice: 'off', options: ['off'] };

  private get synth(): SpeechSynthesis | null {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  }

  // the browser lists its voices a moment after the page opens
  private start(): void {
    if (this.started || !this.synth) return;
    this.started = true;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'male' || saved === 'female' || saved === 'on' || saved === 'off') this.wanted = saved;
    } catch {
      // storage may be blocked; the choice then lasts as long as the page
    }
    this.load();
    this.synth.addEventListener?.('voiceschanged', () => this.load());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
    });
    window.addEventListener('pagehide', () => this.stop());
  }

  private load(): void {
    this.voices = pickVoices(this.synth?.getVoices() ?? []);
    this.update();
  }

  private update(): void {
    const found = (['male', 'female', 'on'] as const).filter((kind) => this.voices[kind]);
    const options: VoiceChoice[] = [...found, 'off'];
    // the saved choice if this device has it, else the first voice (a man's first, as on the desktop)
    const choice = this.wanted && options.includes(this.wanted) ? this.wanted : options[0];
    if (choice === this.snapshot.choice && options.join() === this.snapshot.options.join()) return;
    this.snapshot = { choice, options };
    for (const listener of this.listeners) listener();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.start();
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  // the next choice: male, female, off (or on, off)
  cycle(): void {
    this.start();
    const { options, choice } = this.snapshot;
    this.wanted = options[(options.indexOf(choice) + 1) % options.length];
    try {
      window.localStorage.setItem(STORAGE_KEY, this.wanted);
    } catch {
      // as above
    }
    this.update();
    if (this.wanted === 'off') this.stop();
    else if (this.wanted !== 'on') this.say(PREVIEW);
  }

  // say a line now, cutting off whatever was being said
  say(text: string): void {
    this.start();
    this.stop();
    const time = now();
    this.startedAt = time;
    const voice = this.snapshot.choice === 'off' ? undefined : this.voices[this.snapshot.choice];
    if (!voice || !this.synth) {
      this.readUntil = time + text.length / 16 + 0.8; // read it from the screen
      return;
    }
    this.readUntil = time + text.length / 30;
    this.speakUntil = time + text.length / 9 + 6;
    // a sentence at a time: some browsers cut long speech off
    this.utterances = text.split(/(?<=[.?!])\s+/).map((sentence) => {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.pitch = this.snapshot.choice === 'female' ? 1.05 : 0.95;
      return utterance;
    });
    for (const utterance of this.utterances) this.synth.speak(utterance);
  }

  stop(): void {
    this.readUntil = 0;
    this.speakUntil = 0;
    this.utterances = [];
    this.synth?.cancel();
  }

  // still speaking, or the words still need time to be read
  busy(): boolean {
    const time = now();
    if (time < this.readUntil) return true;
    const synth = this.synth;
    if (!synth || time >= this.speakUntil) return false;
    return synth.speaking || synth.pending || time < this.startedAt + 0.6;
  }
}

export const coachVoice = new CoachVoice();

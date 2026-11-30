export type SpeechPriority = 'standard' | 'critical';

export interface SpeechQueueInput {
  text: string;
  rate: number;
  priority: SpeechPriority;
  source: string;
}

export interface QueuedSpeech extends SpeechQueueInput {
  id: string;
}

export interface SpeechQueueState {
  current: QueuedSpeech | null;
  pending: QueuedSpeech[];
  last: QueuedSpeech | null;
}

let sequence = 0;

const nextId = () => {
  sequence += 1;
  return `speech-${sequence}`;
};

export class SpeechQueue {
  private current: QueuedSpeech | null = null;
  private pending: QueuedSpeech[] = [];
  private last: QueuedSpeech | null = null;

  enqueue(input: SpeechQueueInput): QueuedSpeech | null {
    if (!input.text.trim()) return null;
    if (this.current?.text === input.text || this.pending.some((item) => item.text === input.text)) return null;
    if (this.current?.priority === 'critical' && input.priority !== 'critical') return null;

    const item: QueuedSpeech = { ...input, id: nextId() };
    this.pending.push(item);
    return item;
  }

  next(): QueuedSpeech | null {
    if (this.current) return null;
    const item = this.pending.shift();
    if (!item) return null;
    this.current = item;
    return item;
  }

  complete(): QueuedSpeech | null {
    if (this.current) this.last = this.current;
    this.current = null;
    return this.next();
  }

  stop(): QueuedSpeech | null {
    const stopped = this.current;
    if (stopped) this.last = stopped;
    this.current = null;
    this.pending = [];
    return stopped;
  }

  cancel(): void {
    this.current = null;
    this.pending = [];
    this.last = null;
  }

  replay(): QueuedSpeech | null {
    const source = this.current ?? this.last;
    if (!source) return null;
    this.cancel();
    const replayItem: QueuedSpeech = {
      ...source,
      id: nextId(),
      priority: 'critical',
      source: `${source.source}:replay`
    };
    this.pending.push(replayItem);
    return this.next();
  }

  hasCriticalSpeech(): boolean {
    return this.current?.priority === 'critical' || this.pending.some((item) => item.priority === 'critical');
  }

  getState(): SpeechQueueState {
    return {
      current: this.current,
      pending: [...this.pending],
      last: this.last
    };
  }
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { SpeechQueue } from '../src/services/feedback/speechQueue.ts';

const input = (text: string, priority: 'standard' | 'critical' = 'standard') => ({
  text,
  rate: 1,
  priority,
  source: 'test'
});

test('speech queue plays items sequentially and remembers the last item', () => {
  const queue = new SpeechQueue();
  assert.ok(queue.enqueue(input('one')));
  assert.ok(queue.enqueue(input('two')));

  assert.equal(queue.next()?.text, 'one');
  assert.equal(queue.next(), null);
  assert.equal(queue.complete()?.text, 'two');
  assert.equal(queue.getState().last?.text, 'one');
});

test('speech queue drops duplicates', () => {
  const queue = new SpeechQueue();
  queue.enqueue(input('first'));
  const duplicate = queue.enqueue(input('first'));

  assert.equal(duplicate, null);
  assert.equal(queue.getState().pending.length, 1);
});

test('critical speech cannot be interrupted by standard speech', () => {
  const queue = new SpeechQueue();
  queue.enqueue(input('critical read-back', 'critical'));
  const current = queue.next();

  assert.equal(current?.priority, 'critical');
  assert.equal(queue.enqueue(input('later navigation update')), null);
  assert.ok(queue.enqueue(input('repeat read-back', 'critical')));
});

test('stop clears the queue but keeps the last spoken item', () => {
  const queue = new SpeechQueue();
  queue.enqueue(input('first'));
  queue.enqueue(input('second'));
  queue.next();
  queue.stop();

  const state = queue.getState();
  assert.equal(state.current, null);
  assert.equal(state.pending.length, 0);
  assert.equal(state.last?.text, 'first');
});

test('cancel removes all speech history', () => {
  const queue = new SpeechQueue();
  queue.enqueue(input('first'));
  queue.next();
  queue.cancel();

  const state = queue.getState();
  assert.equal(state.current, null);
  assert.equal(state.pending.length, 0);
  assert.equal(state.last, null);
});

test('replay promotes the last item to critical speech', () => {
  const queue = new SpeechQueue();
  queue.enqueue(input('read-back'));
  queue.next();
  queue.complete();

  const replayed = queue.replay();
  assert.equal(replayed?.text, 'read-back');
  assert.equal(replayed?.priority, 'critical');
  assert.equal(replayed?.source, 'test:replay');
  assert.equal(queue.hasCriticalSpeech(), true);
});

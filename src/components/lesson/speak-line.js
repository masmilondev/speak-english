import { speak } from '../../core/speech.js';
import { personalize } from '../../core/content.js';

/** Speaks an English line with the learner's name, voice and speed. Resolves when speech ends or is stopped. */
export function speakLine(ctx, text) {
  const { settings } = ctx.store.get();
  return speak(personalize(text, settings), { rate: settings.rate, voiceURI: settings.voiceURI });
}

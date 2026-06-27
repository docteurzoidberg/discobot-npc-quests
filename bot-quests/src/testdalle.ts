import * as dotenv from 'dotenv';

dotenv.config({
  path:
    `${__dirname}/../.env` +
    (process.env.NODE_ENV ? `.${process.env.NODE_ENV}` : ''),
});

import * as dalle from './lib/openai-dall-e';
import * as tppt from './lib/tppt-api';

const channel = 'Café';
const questTitle = 'Boire le café';
const questDescription = 'Quête répétable, qui consiste à boire un café';

(async () => {
  try {
    console.log('1/3 — génération du prompt (gpt-4o-mini)…');
    let prompt = await dalle.getPromptWithGpt(questTitle, questDescription, channel);
    if (!prompt.includes('PROMPT:')) {
      throw new Error('Réponse prompt invalide: ' + prompt);
    }
    prompt = prompt.replace('PROMPT:', '').trim();
    console.log('   prompt =', prompt);

    console.log('2/3 — génération de l’image (gpt-image-1-mini)…');
    const image = await dalle.getDallEImage(prompt);
    if (!image) {
      throw new Error('aucune image renvoyée par gpt-image');
    }
    console.log('   image =', image.length, 'octets');

    console.log('3/3 — upload sur Zipline…');
    const tpptUrl = await tppt.dalle2tppt(image);
    console.log('   tppt url =', tpptUrl);

    console.log('\n✅ Chaîne gpt-4o-mini → gpt-image-1-mini → Zipline OK');
  } catch (e) {
    console.error('❌ Chaîne échouée:', e);
    process.exit(1);
  }
})();

export {};

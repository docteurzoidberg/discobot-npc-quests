import * as dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config({
  path:
    __dirname + '/../../.env' + (process.env.NODE_ENV || '' !== '')
      ? '.' + process.env.NODE_ENV
      : '',
});

console.log(__dirname);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function getPromptWithGpt(title: string, description: string | null | undefined, channel: string | null | undefined) {

  const response = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        "role": "system",
        "content": "you are a program that make a specific DALL-E 2 optimized prompt for illustrating a French rpg game quests based on this json example:\n\n{\n\"channel\" : \"This is be the quest line\"\n \"title\" :  \"This is the quest's title\",\n\"description\": 'This is the quest description'\n}\n\nThe output prompt must specify to illustrate the quest provided .\n\nThe image is tiny so add only essentials details to the prompt for better pixel art. \n\nPrompt will be ended with, as-is  \"isometric, top-down,  pixel art, rpg style\" \n\nEverything in provided data is in french and must be translated in english for a better prompt output.\n\nrespond with PROMPT: then the prompt\n\n\n"
      },
      {
        "role": "user",
        "content": "{\n\"channel\" : \"Tracteur\"\n \"title\" :  \"Trouver des bras de levage\",\n\"description\": 'Trouver des bras de levage adapté au tracteur pour le leve-palette'\n}"
      },
      {
        "role": "assistant",
        "content": "PROMPT: Illustrate a quest where the player needs to find lifting arms suitable for the tractor for the pallet lift. \n\nisometric, top-down, pixel art, rpg style"
      },
      {
        "role": "user",
        "content": JSON.stringify({ channel: channel || '', title: title, description: description || '' }, null, 2)
      }
    ],
    temperature: 1,
    max_tokens: 256,
    top_p: 1,
    frequency_penalty: 0,
    presence_penalty: 0,
  });

  return response.choices[0].message?.content ?? '';
}


export async function getDallEImage(prompt, avatarUrl: string = '') {
  //TODO: handle avatar when api permits
  //console.log(__dirname);
  //console.log(process.env.OPENAI_API_KEY);
  // Generate image from prompt.
  const response = await openai.images.generate({
    prompt: prompt,
    n: 1,
    size: '512x512',
  });
  const first = response?.data?.[0];
  return first?.url ?? '';
}

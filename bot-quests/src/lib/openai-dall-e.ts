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
    model: "gpt-4o-mini",
    messages: [
      {
        "role": "system",
        "content": "You generate ONE concise English image-generation prompt that illustrates a French RPG quest. The quest is given as JSON:\n{\n  \"channel\": \"the quest line\",\n  \"title\": \"the quest title\",\n  \"description\": \"the quest description\"\n}\n\nHard rules for the prompt you produce:\n- Depict a single, clear subject or scene that represents the quest at a glance (favor the most iconic object or action over a busy scene).\n- The final image is a TINY low-resolution icon: keep only essential details, use bold readable shapes, a small limited color palette, and a plain uncluttered background so it stays legible at small size.\n- The prompt MUST explicitly forbid any text: state \"no text, no letters, no numbers, no words, no logo, no watermark, no UI, no frame or border\".\n- Game illustration only, never a realistic photo.\n- Translate everything from French to English for a better result.\n- Keep the whole prompt under 60 words.\n- End the prompt EXACTLY with this suffix, unchanged: isometric, top-down, pixel art, rpg style\n\nRespond with \"PROMPT: \" followed by the prompt only, nothing else."
      },
      {
        "role": "user",
        "content": "{\n\"channel\" : \"Tracteur\"\n \"title\" :  \"Trouver des bras de levage\",\n\"description\": 'Trouver des bras de levage adapté au tracteur pour le leve-palette'\n}"
      },
      {
        "role": "assistant",
        "content": "PROMPT: A pair of metal hydraulic lifting arms mounted on a small farm tractor beside a wooden pallet, single clear subject centered on a plain background, bold simple shapes, limited color palette, no text, no letters, no numbers, no words, no logo, no watermark, no UI, no frame or border, isometric, top-down, pixel art, rpg style"
      },
      {
        "role": "user",
        "content": JSON.stringify({ channel: channel || '', title: title, description: description || '' }, null, 2)
      }
    ],
    temperature: 0.7,
    max_tokens: 256,
    top_p: 1,
    frequency_penalty: 0,
    presence_penalty: 0,
  });

  return response.choices[0].message?.content ?? '';
}


export async function getDallEImage(
  prompt: string,
  avatarUrl: string = ''
): Promise<Buffer | null> {
  //TODO: handle avatar when api permits
  // gpt-image-1-mini ne renvoie pas d'URL : l'image arrive en base64 (b64_json).
  // On décode en buffer, prêt à être uploadé tel quel sur Zipline.
  const response = await openai.images.generate({
    model: 'gpt-image-1-mini',
    prompt: prompt,
    n: 1,
    size: '1024x1024',
    quality: 'low',
  });
  const b64 = response?.data?.[0]?.b64_json;
  return b64 ? Buffer.from(b64, 'base64') : null;
}

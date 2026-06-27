import * as dotenv from 'dotenv';

dotenv.config({
  path:
    `${__dirname}/../../.env` +
    (process.env.NODE_ENV ? `.${process.env.NODE_ENV}` : ''),
});

import fetch = require('node-fetch');
import FormData = require('form-data');

const TPPT_TOKEN = process.env.TPPT_TOKEN || '';
const TPPT_URL = process.env.TPPT_URL || '';

// Réponse de l'endpoint d'upload Zipline v4 : { files: [{ id, type, url }] }
interface ZiplineUploadResponse {
  files?: Array<{ id?: string; type?: string; url?: string }>;
}

// envoie le buffer à Zipline (POST /api/upload, champ multipart "file")
const _uploadToZipline = async (
  buffer: Buffer
): Promise<ZiplineUploadResponse> => {
  const form = new FormData();
  form.append('file', buffer, 'image.png');
  const response = await fetch(`${TPPT_URL}/api/upload`, {
    method: 'POST',
    body: form,
    headers: {
      authorization: TPPT_TOKEN,
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`upload Zipline échoué: ${response.status} ${text}`);
  }
  return response.json() as Promise<ZiplineUploadResponse>;
};

// upload le buffer d'image (généré par gpt-image) sur Zipline ;
// renvoie l'URL hébergée (vide si la réponse ne contient pas de fichier).
// Zipline peut renvoyer du http:// ; on force https:// car Discord ne
// proxifie/affiche pas fiablement les images d'embed servies en http.
export const dalle2tppt = async (image: Buffer): Promise<string> => {
  const response = await _uploadToZipline(image);
  const url = response.files?.[0]?.url ?? '';
  return url.replace(/^http:\/\//, 'https://');
};

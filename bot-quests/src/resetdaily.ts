import dotenv from 'dotenv';

dotenv.config({
  path:
    __dirname +
    '/../.env' +
    (process.env.NODE_ENV ? '.' + process.env.NODE_ENV : ''),
});

import { default as logger } from './logger';
import { NpcQuestsApiClient } from 'npc-quests-api-client';

//parsing env variables
const API_URL = process.env.API_URL || false;

//test api url is set
if (!API_URL) {
  logger.fatal('API_URL environment variable not set');
  process.exit(1);
}


const main = async () => {
  try {
    const apiClient = new NpcQuestsApiClient({ baseUrl: API_URL });
    const result = await apiClient.resetDailyQuests();
    logger.info(`Result:`);
    logger.info(result);
  } catch (err) {
    logger.error(`Error reseting daily quests: ${err}`);
    logger.debug((err as Error).stack);
  }
};

//async wrapper for main function
(async () => {
  try {
    await main();
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
})();

export { };

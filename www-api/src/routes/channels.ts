import express, { Response } from 'express';
import { getChannelsIds, getChannelQuests } from '../lib/quests';
import { RequestWithLogger } from '../types/express';

const router = express.Router();

type LoggerRequest = RequestWithLogger;

const getChannelsWithQuests = async (req: LoggerRequest, res: Response): Promise<void> => {
  const { logger } = req;
  logger?.info('getChannelsWithQuests');

  const channelsWithQuests: string[] = [];
  const channels = await getChannelsIds();
  for (const channelId of channels) {
    const quests = await getChannelQuests(channelId);
    if (quests && quests.length > 0) {
      channelsWithQuests.push(channelId);
    }
  }
  res.json(channelsWithQuests);
};

const getChannels = async (req: LoggerRequest, res: Response): Promise<void> => {
  const { logger } = req;
  logger?.info('getChannels');
  const channels = await getChannelsIds();
  res.json(channels);
};

router.get('/', getChannels);
router.get('/withquests', getChannelsWithQuests);

export default router;

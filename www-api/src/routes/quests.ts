import express, { Response } from 'express';
import { QuestCreateInput, QuestObject, ErrorResponse } from 'npc-quests-shared-types';
import {
  getChannelQuestById, addChannelQuest, getChannelQuests, updateChannelQuest,
  startChannelQuest, stopChannelQuest, completeChannelQuest, uncompleteChannelQuest,
  deleteChannelQuest, undeleteChannelQuest,
  addPlayerToQuest, removePlayerFromQuest,
  addTagToChannelQuest, removeTagFromChannelQuest,
  resetDailyQuests, resetChannelDailyQuests,
} from '../lib/quests';
import { RequestWithLogger } from '../types/express';

const router = express.Router();

const notFound = (res: Response, error = 'Quest not found'): void => {
  const body: ErrorResponse = { error };
  res.status(404).json(body);
};

const getChannelQuestByIdHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId } = req.params;
  req.logger?.info('getChannelQuestById', { channelId, questId });
  const quest = await getChannelQuestById(channelId, questId);
  if (!quest) {
    notFound(res);
    return;
  }
  res.json(quest);
};

const addChannelQuestHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId } = req.params;
  const body = req.body as Partial<QuestCreateInput>;
  req.logger?.info('addChannelQuest', { channelId });

  // Field validation lives in the lib (_checkQuestObject), which throws
  // ValidationError -> 400 via the central errorHandler. Here we only normalize
  // numeric ids and default the creation date; an array guard on players avoids
  // a TypeError before the lib gets a chance to reject a malformed body.
  const questObject = {
    ...body,
    createdBy: body.createdBy != null ? Number(body.createdBy) : body.createdBy,
    dateCreated: body.dateCreated ? new Date(body.dateCreated).toISOString() : new Date().toISOString(),
    players: Array.isArray(body.players)
      ? body.players.map((player) => ({ id: Number(player.id) }))
      : body.players,
  } as QuestObject;

  const quest = await addChannelQuest(channelId, questObject);
  res.json(quest);
};

const getChannelQuestsHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId } = req.params;
  req.logger?.info('getChannelQuests', { channelId });
  const quests = await getChannelQuests(channelId);
  if (!quests || quests.length === 0) {
    notFound(res, 'No quests found');
    return;
  }
  res.json(quests);
};

const startChannelQuestHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  req.logger?.info('startChannelQuest', { channelId, questId, userId });
  const quest = await startChannelQuest(channelId, questId, Number(userId));
  res.json(quest);
};

const stopChannelQuestHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  req.logger?.info('stopChannelQuest', { channelId, questId, userId });
  const quest = await stopChannelQuest(channelId, questId, Number(userId));
  res.json(quest);
};

const completeChannelQuestHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  req.logger?.info('completeChannelQuest', { channelId, questId, userId });
  const quest = await completeChannelQuest(channelId, questId, Number(userId));
  res.json(quest);
};

const updateChannelQuestHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId } = req.params;
  req.logger?.info('updateChannelQuest', { channelId, questId });
  // The client wraps the payload as { quest }.
  const { quest } = req.body as { quest: QuestObject };
  const updated = await updateChannelQuest(channelId, questId, quest);
  res.json(updated);
};

const addPlayerHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  req.logger?.info('addPlayerToQuest', { channelId, questId, userId });
  const quest = await addPlayerToQuest(channelId, questId, Number(userId));
  res.json(quest);
};

const removePlayerHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  req.logger?.info('removePlayerFromQuest', { channelId, questId, userId });
  const quest = await removePlayerFromQuest(channelId, questId, Number(userId));
  res.json(quest);
};

const addTagHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId } = req.params;
  const { tag } = req.body as { tag: string };
  req.logger?.info('addTagToChannelQuest', { channelId, questId, tag });
  const quest = await addTagToChannelQuest(channelId, questId, { tag });
  res.json(quest);
};

const removeTagHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId, questId } = req.params;
  const { tag } = req.body as { tag: string };
  req.logger?.info('removeTagFromChannelQuest', { channelId, questId, tag });
  const quest = await removeTagFromChannelQuest(channelId, questId, { tag });
  res.json(quest);
};

const resetDailyQuestsHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  req.logger?.info('resetDailyQuests');
  const quests = await resetDailyQuests();
  res.json(quests);
};

const resetChannelDailyQuestsHandler = async (req: RequestWithLogger, res: Response): Promise<void> => {
  const { channelId } = req.params;
  req.logger?.info('resetChannelDailyQuests', { channelId });
  const quests = await resetChannelDailyQuests(channelId);
  res.json(quests);
};

// `/reset` must be registered before the generic `/:channelId` POST, otherwise
// Express would match it with channelId = "reset".
router.post('/reset', resetDailyQuestsHandler);
router.post('/:channelId/reset', resetChannelDailyQuestsHandler);
router.post('/:channelId', addChannelQuestHandler);
router.get('/:channelId/:questId', getChannelQuestByIdHandler);
router.get('/:channelId', getChannelQuestsHandler);
router.put('/:channelId/:questId', updateChannelQuestHandler);
router.put('/:channelId/:questId/start/:userId', startChannelQuestHandler);
router.put('/:channelId/:questId/stop/:userId', stopChannelQuestHandler);
router.put('/:channelId/:questId/complete/:userId', completeChannelQuestHandler);
router.put('/:channelId/:questId/addplayer/:userId', addPlayerHandler);
router.delete('/:channelId/:questId/removeplayer/:userId', removePlayerHandler);
router.post('/:channelId/:questId/tag', addTagHandler);
router.delete('/:channelId/:questId/tag', removeTagHandler);
// Errors (invalid id -> 400, quest not found -> 404) bubble up to the central
// errorHandler, which maps the error's statusCode to the response.
router.put('/:channelId/:questId/uncomplete', async (req: RequestWithLogger, res: Response) => {
  const { channelId, questId } = req.params;
  req.logger?.info('uncompleteChannelQuest', { channelId, questId });
  const quest = await uncompleteChannelQuest(channelId, questId);
  res.status(200).json(quest);
});
router.delete('/:channelId/:questId', async (req: RequestWithLogger, res: Response) => {
  const { channelId, questId } = req.params;
  req.logger?.info('deleteChannelQuest', { channelId, questId });
  const quest = await deleteChannelQuest(channelId, questId);
  res.status(200).json(quest);
});
router.put('/:channelId/:questId/undelete', async (req: RequestWithLogger, res: Response) => {
  const { channelId, questId } = req.params;
  req.logger?.info('undeleteChannelQuest', { channelId, questId });
  const quest = await undeleteChannelQuest(channelId, questId);
  res.status(200).json(quest);
});

export default router;

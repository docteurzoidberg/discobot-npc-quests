import express, { Response } from 'express';
import { QuestCreateInput, QuestObject, ErrorResponse } from 'npc-quests-shared-types';
import { getChannelQuestById, addChannelQuest, getChannelQuests, startChannelQuest, stopChannelQuest, completeChannelQuest, uncompleteChannelQuest, deleteChannelQuest, undeleteChannelQuest } from '../lib/quests';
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

router.post('/:channelId', addChannelQuestHandler);
router.get('/:channelId/:questId', getChannelQuestByIdHandler);
router.get('/:channelId', getChannelQuestsHandler);
router.put('/:channelId/:questId/start/:userId', startChannelQuestHandler);
router.put('/:channelId/:questId/stop/:userId', stopChannelQuestHandler);
router.put('/:channelId/:questId/complete/:userId', completeChannelQuestHandler);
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

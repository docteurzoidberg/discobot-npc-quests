import express, { Request, Response } from 'express';
import { getChannelQuestById, addChannelQuest, getChannelQuests, startChannelQuest, stopChannelQuest, completeChannelQuest, uncompleteChannelQuest, deleteChannelQuest, undeleteChannelQuest } from '../lib/quests';

const router = express.Router();

const getChannelQuestByIdHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId, questId } = req.params;
  const quest = await getChannelQuestById(channelId, questId);
  if (!quest) {
    res.status(404).send('Quest not found');
    return;
  }
  res.json(quest);
};

const addChannelQuestHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId } = req.params;
  const { id, title, description, createdBy, dateCreated, players, give, image, icon } = req.body;

  // Validate required fields up-front so a malformed body returns 400 instead of
  // throwing deeper in the lib (which would surface as a 500 / unhandled error).
  if (!id) {
    res.status(400).send('Missing id');
    return;
  }
  if (!title) {
    res.status(400).send('Missing title');
    return;
  }
  if (!description) {
    res.status(400).send('Missing description');
    return;
  }
  if (createdBy === undefined || createdBy === null) {
    res.status(400).send('Missing createdBy');
    return;
  }
  if (!Array.isArray(players) || !players.every((player: any) => player && player.id !== undefined && player.id !== null)) {
    res.status(400).send('Invalid players');
    return;
  }
  if (!icon) {
    res.status(400).send('Missing icon');
    return;
  }

  const questObject = {
    id,
    title,
    description,
    createdBy: Number(createdBy),
    dateCreated: dateCreated ? new Date(dateCreated).toISOString() : new Date().toISOString(),
    players: players.map((player: { id: string | number }) => ({ id: Number(player.id) })),
    give,
    image,
    icon,
  } as any;

  const quest = await addChannelQuest(channelId, questObject);
  res.json(quest);
};

const getChannelQuestsHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId } = req.params;
  const quests = await getChannelQuests(channelId);
  if (!quests || quests.length === 0) {
    res.status(404).send('No quests found');
    return;
  }
  res.json(quests);
};

const startChannelQuestHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  const quest = await startChannelQuest(channelId, questId, Number(userId));
  if (!quest) {
    res.status(404).send('Quest not found');
    return;
  }
  res.json(quest);
};

const stopChannelQuestHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  const quest = await stopChannelQuest(channelId, questId, Number(userId));
  if (!quest) {
    res.status(404).send('Quest not found');
    return;
  }
  res.json(quest);
};

const completeChannelQuestHandler = async (req: Request, res: Response): Promise<void> => {
  const { channelId, questId, userId } = req.params;
  const quest = await completeChannelQuest(channelId, questId, Number(userId));
  if (!quest) {
    res.status(404).send('Quest not found');
    return;
  }
  res.json(quest);
};

router.post('/:channelId', addChannelQuestHandler);
router.get('/:channelId/:questId', getChannelQuestByIdHandler);
router.get('/:channelId', getChannelQuestsHandler);
router.put('/:channelId/:questId/start/:userId', startChannelQuestHandler);
router.put('/:channelId/:questId/stop/:userId', stopChannelQuestHandler);
router.put('/:channelId/:questId/complete/:userId', completeChannelQuestHandler);
router.put('/:channelId/:questId/uncomplete', async (req, res) => {
  const { channelId, questId } = req.params;
  try {
    const quest = await uncompleteChannelQuest(channelId, questId);
    res.status(200).json(quest);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(404).json({ error: errorMessage });
  }
});
router.delete('/:channelId/:questId', async (req, res) => {
  const { channelId, questId } = req.params;
  try {
    const quest = await deleteChannelQuest(channelId, questId);
    res.status(200).json(quest);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(404).json({ error: errorMessage });
  }
});
router.put('/:channelId/:questId/undelete', async (req, res) => {
  const { channelId, questId } = req.params;
  try {
    const quest = await undeleteChannelQuest(channelId, questId);
    res.status(200).json(quest);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(404).json({ error: errorMessage });
  }
});

export default router;

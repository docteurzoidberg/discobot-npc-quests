import express, { Response } from 'express';
import { getUserIds, getUsers, getUserSettings, setUserSettings, getUserSetting, setUserSetting, deleteUserSetting } from '../lib/users';
import { RequestWithLogger } from '../types/express';

const router = express.Router();

type LoggerRequest = RequestWithLogger;

interface UserSettings { [key: string]: unknown }

const getUsersHandler = async (req: LoggerRequest, res: Response): Promise<void> => {
  req.logger?.info('getUsers');
  const users = await getUsers();
  res.json(users);
};

const getUserSettingsHandler = async (req: LoggerRequest, res: Response): Promise<void> => {
  const userId = req.params.userId;
  req.logger?.info('getUserSettings', userId);
  const userSettings = await getUserSettings(Number(userId));
  res.json(userSettings);
};

const setUserSettingsHandler = async (req: LoggerRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const settings = req.body as UserSettings;
  req.logger?.info('updateUserSettings', { userId, settings });
  const savedSettings = await setUserSettings(Number(userId), settings);
  res.json(savedSettings);
};

router.get('/', getUsersHandler);
router.get('/:userId/settings', getUserSettingsHandler);
router.put('/:userId/settings', setUserSettingsHandler);
// Per-key setting operations
router.get('/:userId/settings/:key', async (req: LoggerRequest, res: Response) => {
  const { userId, key } = req.params;
  req.logger?.info('getUserSetting', { userId, key });
  const value = await getUserSetting(Number(userId), key);
  if (value === undefined) {
    res.status(404).json({ error: 'Setting not found' });
    return;
  }
  res.json({ key, value });
});

router.put('/:userId/settings/:key', async (req: LoggerRequest, res: Response) => {
  const { userId, key } = req.params;
  const { value } = req.body as { value: unknown };
  req.logger?.info('setUserSetting', { userId, key, value });
  const saved = await setUserSetting(Number(userId), key, value);
  res.json({ key, value: saved });
});

router.delete('/:userId/settings/:key', async (req: LoggerRequest, res: Response) => {
  const { userId, key } = req.params;
  req.logger?.info('deleteUserSetting', { userId, key });
  const result = await deleteUserSetting(Number(userId), key);
  if (!result.deleted) {
    res.status(404).json({ error: 'Setting not found' });
    return;
  }
  res.json({ key, deleted: true, previousValue: result.previousValue });
});

export default router;

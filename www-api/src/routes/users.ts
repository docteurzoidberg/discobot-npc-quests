import express, { Response } from 'express';
import { UserSettings } from '@shared/User';
import { ErrorResponse, UserSettingEntry, DeleteSettingResult } from '@shared/api';
import { getUserIds, getUsers, getUserSettings, setUserSettings, getUserSetting, setUserSetting, deleteUserSetting } from '../lib/users';
import { RequestWithLogger } from '../types/express';

const router = express.Router();

type LoggerRequest = RequestWithLogger;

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
    const body: ErrorResponse = { error: 'Setting not found' };
    res.status(404).json(body);
    return;
  }
  const body: UserSettingEntry = { key, value };
  res.json(body);
});

router.put('/:userId/settings/:key', async (req: LoggerRequest, res: Response) => {
  const { userId, key } = req.params;
  const { value } = req.body as { value: unknown };
  req.logger?.info('setUserSetting', { userId, key, value });
  const saved = await setUserSetting(Number(userId), key, value);
  const body: UserSettingEntry = { key, value: saved };
  res.json(body);
});

router.delete('/:userId/settings/:key', async (req: LoggerRequest, res: Response) => {
  const { userId, key } = req.params;
  req.logger?.info('deleteUserSetting', { userId, key });
  const result = await deleteUserSetting(Number(userId), key);
  if (!result.deleted) {
    const body: ErrorResponse = { error: 'Setting not found' };
    res.status(404).json(body);
    return;
  }
  const body: DeleteSettingResult = { key, deleted: true, previousValue: result.previousValue };
  res.json(body);
});

export default router;

import type { QuestObject, QuestCreateInput, QuestUpdateInput } from '@shared/QuestObject';
import type { User, UserSettings } from '@shared/User';
import type { ChannelId, QuestId, UserId } from '@shared/ids';
import type { DeleteSettingResult, UserSettingEntry } from '@shared/api';

export interface ApiClientOptions {
  baseUrl: string; // e.g. http://localhost:5000
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}

export class NpcQuestsApiClient {
  private baseUrl: string;
  private headers: Record<string, string>;
  private fetchFn: typeof fetch;


  constructor(opts: ApiClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.headers = opts.headers ?? { 'Content-Type': 'application/json' };
    this.fetchFn = opts.fetchImpl ?? fetch;
  }

  // Daily quest resets
  async resetDailyQuests(): Promise<QuestObject[]> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/reset`, { method: 'POST', headers: this.headers });
    if (!res.ok) throw new Error(`Failed to reset daily quests: ${res.status}`);
    return (await res.json()) as QuestObject[];
  }

  async resetDailyQuestsInChannel(channelId: ChannelId): Promise<QuestObject[]> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/reset`, { method: 'POST', headers: this.headers });
    if (!res.ok) throw new Error(`Failed to reset daily quests in channel: ${res.status}`);
    return (await res.json()) as QuestObject[];
  }

  // Quests
  async createQuest(channelId: ChannelId, quest: QuestCreateInput): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(quest),
    });
    if (!res.ok) throw new Error(`Failed to create quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async getQuest(channelId: ChannelId, questId: QuestId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`);
    if (res.status === 404) throw new Error('Quest not found');
    if (!res.ok) throw new Error(`Failed to get quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async listQuests(channelId: ChannelId): Promise<QuestObject[]> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}`);
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Failed to list quests: ${res.status}`);
    return (await res.json()) as QuestObject[];
  }

  async startQuest(channelId: ChannelId, questId: QuestId, userId: UserId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/start/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to start quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async stopQuest(channelId: ChannelId, questId: QuestId, userId: UserId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/stop/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to stop quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async completeQuest(channelId: ChannelId, questId: QuestId, userId: UserId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/complete/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to complete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async uncompleteQuest(channelId: ChannelId, questId: QuestId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/uncomplete`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to uncomplete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async deleteQuest(channelId: ChannelId, questId: QuestId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to delete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async undeleteQuest(channelId: ChannelId, questId: QuestId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/undelete`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to undelete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Update quest
  async updateQuest(channelId: ChannelId, questId: QuestId, quest: QuestUpdateInput): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify({ quest }),
    });
    if (!res.ok) throw new Error(`Failed to update quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Players on a quest
  async addPlayer(channelId: ChannelId, questId: QuestId, userId: UserId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/addplayer/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to add player to quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async removePlayer(channelId: ChannelId, questId: QuestId, userId: UserId): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/removeplayer/${userId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to remove player from quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Tags on a quest
  async addTag(channelId: ChannelId, questId: QuestId, tag: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/tag`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ tag }),
    });
    if (!res.ok) throw new Error(`Failed to add tag to quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async removeTag(channelId: ChannelId, questId: QuestId, tag: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/tag`, {
      method: 'DELETE',
      headers: this.headers,
      body: JSON.stringify({ tag }),
    });
    if (!res.ok) throw new Error(`Failed to remove tag from quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Channels
  async listChannels(): Promise<ChannelId[]> {
    const res = await this.fetchFn(`${this.baseUrl}/channels`);
    if (!res.ok) throw new Error(`Failed to list channels: ${res.status}`);
    return (await res.json()) as ChannelId[];
  }

  async listChannelsWithQuests(): Promise<ChannelId[]> {
    const res = await this.fetchFn(`${this.baseUrl}/channels/withquests`);
    if (!res.ok) throw new Error(`Failed to list channels with quests: ${res.status}`);
    return (await res.json()) as ChannelId[];
  }

  // Users
  async listUsers(): Promise<User[]> {
    const res = await this.fetchFn(`${this.baseUrl}/users`);
    if (!res.ok) throw new Error(`Failed to list users: ${res.status}`);
    return (await res.json()) as User[];
  }

  async getUserSettings(userId: UserId): Promise<UserSettings | null> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings`);
    if (!res.ok) throw new Error(`Failed to get user settings: ${res.status}`);
    return (await res.json()) as UserSettings | null;
  }

  async setUserSettings(userId: UserId, settings: UserSettings): Promise<UserSettings> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error(`Failed to set user settings: ${res.status}`);
    return (await res.json()) as UserSettings;
  }

  // Per-key user settings
  async getUserSetting(userId: UserId, key: string): Promise<unknown> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`);
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`Failed to get user setting: ${res.status}`);
    const data = (await res.json()) as UserSettingEntry;
    return data.value;
  }

  async setUserSetting(userId: UserId, key: string, value: unknown): Promise<unknown> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify({ value }),
    });
    if (!res.ok) throw new Error(`Failed to set user setting: ${res.status}`);
    const data = (await res.json()) as UserSettingEntry;
    return data.value;
  }

  async deleteUserSetting(userId: UserId, key: string): Promise<{ deleted: boolean; previousValue?: unknown }> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`, { method: 'DELETE' });
    if (res.status === 404) return { deleted: false };
    if (!res.ok) throw new Error(`Failed to delete user setting: ${res.status}`);
    const data = (await res.json()) as DeleteSettingResult;
    return { deleted: data.deleted, previousValue: data.previousValue };
  }
}

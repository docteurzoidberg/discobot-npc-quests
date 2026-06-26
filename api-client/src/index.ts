import type { QuestObject } from '@shared/QuestObject';
import type { UserSettings } from '@shared/User';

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
  async resetDailyQuests(): Promise<any> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/reset`, { method: 'POST', headers: this.headers });
    if (!res.ok) throw new Error(`Failed to reset daily quests: ${res.status}`);
    return await res.json();
  }

  async resetDailyQuestsInChannel(channelId: string): Promise<any> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/reset`, { method: 'POST', headers: this.headers });
    if (!res.ok) throw new Error(`Failed to reset daily quests in channel: ${res.status}`);
    return await res.json();
  }

  // Quests
  async createQuest(channelId: string, quest: Omit<QuestObject, 'dateUpdated' | 'dateStarted' | 'dateCompleted' | 'dateDeleted' | 'startedBy' | 'completedBy'>): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(quest),
    });
    if (!res.ok) throw new Error(`Failed to create quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async getQuest(channelId: string, questId: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`);
    if (res.status === 404) throw new Error('Quest not found');
    if (!res.ok) throw new Error(`Failed to get quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async listQuests(channelId: string): Promise<QuestObject[]> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}`);
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Failed to list quests: ${res.status}`);
    return (await res.json()) as QuestObject[];
  }

  async startQuest(channelId: string, questId: string, userId: number): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/start/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to start quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async stopQuest(channelId: string, questId: string, userId: number): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/stop/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to stop quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async completeQuest(channelId: string, questId: string, userId: number): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/complete/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to complete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async uncompleteQuest(channelId: string, questId: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/uncomplete`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to uncomplete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async deleteQuest(channelId: string, questId: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to delete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async undeleteQuest(channelId: string, questId: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/undelete`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to undelete quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Update quest
  async updateQuest(channelId: string, questId: string, quest: Partial<QuestObject>): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify({ quest }),
    });
    if (!res.ok) throw new Error(`Failed to update quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Players on a quest
  async addPlayer(channelId: string, questId: string, userId: number): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/addplayer/${userId}`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Failed to add player to quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async removePlayer(channelId: string, questId: string, userId: number): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/removeplayer/${userId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to remove player from quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Tags on a quest
  async addTag(channelId: string, questId: string, tag: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/tag`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ tag }),
    });
    if (!res.ok) throw new Error(`Failed to add tag to quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  async removeTag(channelId: string, questId: string, tag: string): Promise<QuestObject> {
    const res = await this.fetchFn(`${this.baseUrl}/quests/${channelId}/${questId}/tag`, {
      method: 'DELETE',
      headers: this.headers,
      body: JSON.stringify({ tag }),
    });
    if (!res.ok) throw new Error(`Failed to remove tag from quest: ${res.status}`);
    return (await res.json()) as QuestObject;
  }

  // Channels
  async listChannels(): Promise<string[]> {
    const res = await this.fetchFn(`${this.baseUrl}/channels`);
    if (!res.ok) throw new Error(`Failed to list channels: ${res.status}`);
    return (await res.json()) as string[];
  }

  async listChannelsWithQuests(): Promise<string[]> {
    const res = await this.fetchFn(`${this.baseUrl}/channels/withquests`);
    if (!res.ok) throw new Error(`Failed to list channels with quests: ${res.status}`);
    return (await res.json()) as string[];
  }

  // Users
  async listUsers(): Promise<{ id: number; settings: UserSettings }[]> {
    const res = await this.fetchFn(`${this.baseUrl}/users`);
    if (!res.ok) throw new Error(`Failed to list users: ${res.status}`);
    return (await res.json()) as { id: number; settings: UserSettings }[];
  }

  async getUserSettings(userId: number): Promise<UserSettings | null> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings`);
    if (!res.ok) throw new Error(`Failed to get user settings: ${res.status}`);
    return (await res.json()) as UserSettings | null;
  }

  async setUserSettings(userId: number, settings: UserSettings): Promise<UserSettings> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error(`Failed to set user settings: ${res.status}`);
    return (await res.json()) as UserSettings;
  }

  // Per-key user settings
  async getUserSetting(userId: number, key: string): Promise<unknown> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`);
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`Failed to get user setting: ${res.status}`);
    const data = await res.json();
    return data.value;
  }

  async setUserSetting(userId: number, key: string, value: unknown): Promise<unknown> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify({ value }),
    });
    if (!res.ok) throw new Error(`Failed to set user setting: ${res.status}`);
    const data = await res.json();
    return data.value;
  }

  async deleteUserSetting(userId: number, key: string): Promise<{ deleted: boolean; previousValue?: unknown }> {
    const res = await this.fetchFn(`${this.baseUrl}/users/${userId}/settings/${encodeURIComponent(key)}`, { method: 'DELETE' });
    if (res.status === 404) return { deleted: false };
    if (!res.ok) throw new Error(`Failed to delete user setting: ${res.status}`);
    const data = await res.json();
    return { deleted: data.deleted, previousValue: data.previousValue };
  }
}

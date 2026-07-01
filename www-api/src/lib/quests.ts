import { QuestObject, ChannelQuestsDb, ChannelQuestsFile } from "npc-quests-shared-types";
import fs from "fs";
import { ValidationError, NotFoundError } from "./errors";

// Resolve the data path lazily so it honors DATA_PATH even when this module is
// imported before the env is loaded (dotenv runs once in index.ts).
const dataPath = (): string => process.env.DATA_PATH || "./data";

const _checkQuest = (quest: QuestObject): void => {
  if (!quest) throw new Error("No quest found");
  if (!quest.id) throw new Error("No quest.id found");
};

const _checkTag = (tag: string): void => {
  //tag should be a string
  if (typeof tag !== "string") {
    throw new ValidationError(`tag is not a string: ${tag}`);
  }

  //tag length should be between 1 and 20 chars
  if (tag.length > 20 || tag.length < 1) {
    throw new ValidationError(`tag length invalid: ${tag}`);
  }

  //check for invalid characters
  if (!tag.match(/^[a-zA-Z0-9]+$/)) {
    throw new ValidationError(`tag contains invalid characters: ${tag}`);
  }
};

const _checkChannelDatabase = (db: ChannelQuestsDb): void => {
  if (!db) throw new Error("No database found");
  if (!db.quests) throw new Error("No database.quests found");
};

const _checkChannelId = (channelId: string): void => {
  if (!channelId) throw new ValidationError("No channelId provided");
  if (!channelId.match(/^[0-9]+$/))
    throw new ValidationError("Invalid channelId provided: " + channelId);
};

const _checkQuestId = (questId: string): void => {
  if (!questId) throw new ValidationError("No questId provided");
  //quest id is a 2 or more char string
  if (!questId.match(/^[a-zA-Z0-9]{2,}$/))
    throw new ValidationError("Invalid questId provided");
};

const _checkUserId = (userId: string): void => {
  if (!userId) throw new ValidationError("No userId provided");
  //user id is a 2 or more char string
  if (!userId.match(/^[a-zA-Z0-9]{2,}$/))
    throw new ValidationError("Invalid userId provided");
};

// Validate quest object using flat createdBy/dateCreated
const _checkQuestObject = (questObject: any, options: { requireId?: boolean } = {}): void => {
  const { requireId = true } = options;
  if (!questObject) throw new ValidationError("No questObject provided");
  // À la création l'id est généré côté serveur (_getNextUnusedGlobalQuestId),
  // donc on ne l'exige pas ; à l'update la quête cible existe déjà et doit en avoir un.
  if (requireId && !questObject.id) throw new ValidationError("No questObject.id provided");
  if (!questObject.title) throw new ValidationError("No questObject.title provided");
  if (!questObject.description)
    throw new ValidationError("No questObject.description provided");
  if (questObject.createdBy === undefined || questObject.createdBy === null)
    throw new ValidationError("No questObject.createdBy provided");
  if (!Array.isArray(questObject.players) || !questObject.players.every((player: any) => player.id)) {
    throw new ValidationError("Invalid questObject.players structure");
  }
  if (!questObject.icon) throw new ValidationError("No questObject.icon provided");
};

const _checkTagObject = (tagObject: { tag: string }): void => {
  if (!tagObject) throw new ValidationError("No tagObject provided");
  if (!tagObject.tag) throw new ValidationError("No tagObject.tag provided");
  _checkTag(tagObject.tag);
};

// Locate a quest by id (case-insensitive) or throw a 404. Centralizes the
// load-then-find-or-throw pattern shared by every mutating operation.
const _findQuestOrThrow = (db: ChannelQuestsDb, questId: string): QuestObject => {
  const quest = db.quests.find((q) => q.id.toLowerCase() === questId.toLowerCase());
  if (!quest) throw new NotFoundError(`Quest ${questId} not found`);
  return quest;
};

function _generateID(index: number): string {
  let numChars = 2; // number of characters in ID
  let charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; // character set for ID
  let id = ""; // initialize ID string
  index += charset.length;
  while (index >= 0) {
    let digit = index % charset.length; // get current digit
    id = charset[digit] + id; // prepend current character to ID
    index = Math.floor(index / charset.length) - 1; // move to next digit
    numChars++; // increment number of characters in ID
    // check if ID needs to be extended
    if (digit === charset.length - 1) {
      numChars++;
    }
    charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(numChars); // update character set for longer IDs
  }
  return id;
}

async function _getNextUnusedGlobalQuestId() {
  //list channels
  const channelIds = await getChannelsIds();

  //for each channel load the database
  const channelDatabases = await Promise.all(
    channelIds.map((channelId) => _loadChannelDatabase(channelId))
  );

  //for each channel database, get the quest ids
  const channelQuestIds = channelDatabases.map((db) => {
    return db.quests.map((quest) => quest.id);
  });

  //flatten the array
  const allQuestIds = channelQuestIds.flat();

  let index = 0;
  let newQuestId = _generateID(index);
  while (allQuestIds.includes(newQuestId)) {
    index++;
    newQuestId = _generateID(index);
  }
  return newQuestId;
}

async function getChannelsIds() {
  const channelFiles = fs.readdirSync(`${dataPath()}/quests`);
  const channelIds = channelFiles.map((file) => file.replace(".json", ""));
  //filter valid channel ids
  return channelIds.filter((channelId) => channelId.match(/^[0-9]+$/));
}

async function _loadChannelDatabase(channelId: string): Promise<ChannelQuestsDb> {
  _checkChannelId(channelId);
  const databaseFile = `${dataPath()}/quests/${channelId}.json`;
  if (!fs.existsSync(databaseFile)) {
    await _saveChannelDatabase(channelId, { quests: [] });
  }

  const json = await fs.promises.readFile(databaseFile, "utf8");
  let db: ChannelQuestsDb = { quests: [] };
  try {
    db = JSON.parse(json);
  } catch (error) {
    throw new Error(`Error parsing database file: ${error}`);
  }
  return db;
}

async function _saveChannelDatabase(channelId: string, db: ChannelQuestsDb): Promise<void> {
  const databaseFile = `${dataPath()}/quests/${channelId}.json`;
  const newdb: ChannelQuestsFile = {
    version: 1,
    lastUpdated: new Date().toISOString(),
    quests: [...db.quests],
  };
  try {
    await fs.promises.writeFile(
      databaseFile,
      JSON.stringify(newdb, null, 2)
    );
  } catch (error) {
    throw new Error(`Error writing database file: ${error}`);
  }
}

async function addPlayerToQuest(channelId: string, questId: string, userId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkUserId(userId.toString());
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  const quest = _findQuestOrThrow(db, questId);
  if (!quest.players) quest.players = [];
  if (quest.players.some(player => player.id === userId))
    throw new Error(`User ${userId} already in quest ${questId}`);
  quest.players.push({ id: userId });
  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function removePlayerFromQuest(channelId: string, questId: string, userId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkUserId(userId.toString());
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  const quest = _findQuestOrThrow(db, questId);
  if (!quest.players) quest.players = [];
  if (!quest.players.some(player => player.id === userId))
    throw new Error(`User ${userId} not in quest ${questId}`);
  quest.players = quest.players.filter((player) => player.id !== userId);
  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function getChannelQuestById(channelId: string, questId: string): Promise<QuestObject | undefined> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  return db.quests.find((a) => a.id.toLowerCase() === questId.toLowerCase());
}

async function getChannelPlayerQuests(channelId: string, userId: string): Promise<QuestObject[]> {
  _checkChannelId(channelId);
  _checkUserId(userId.toString());
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  return db.quests.filter((a) => a.players.some(player => player.id === userId));
}

async function getChannelQuests(channelId: string): Promise<QuestObject[]> {
  _checkChannelId(channelId);
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  return db.quests;
}

async function getChannelPublicQuests(channelId: string): Promise<QuestObject[]> {
  _checkChannelId(channelId);
  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  return db.quests.filter((a) => !a.private);
}

async function addChannelQuest(channelId: string, questObject: QuestObject): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestObject(questObject, { requireId: false });

  const newId = await _getNextUnusedGlobalQuestId();
  const nowIso = new Date().toISOString();
  const newQuest: QuestObject = {
    id: newId,
    title: questObject.title,
    description: questObject.description,
    createdBy: questObject.createdBy,
    dateCreated: nowIso,
    players: questObject.players.map((player) => ({ id: player.id })),
    give: questObject.give,
    image: questObject.image,
    icon: questObject.icon,
    tags: [],
    dateUpdated: nowIso,
  };

  _checkQuest(newQuest);

  const db = await _loadChannelDatabase(channelId);
  _checkChannelDatabase(db);
  db.quests.forEach((element) => {
    if (element.id.toLowerCase() === newId.toLowerCase()) {
      throw new Error(`Error adding quests: ${newId} already exists`);
    }
  });

  db.quests.push(newQuest);
  await _saveChannelDatabase(channelId, db);
  return newQuest;
}

async function updateChannelQuest(channelId: string, questId: string, questObject: QuestObject): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkQuestObject(questObject);

  const db = await _loadChannelDatabase(channelId);
  const foundIndex = db.quests.findIndex(
    (element) => element.id.toLowerCase() === questId.toLowerCase()
  );
  if (foundIndex === -1) {
    throw new NotFoundError(`Quest ${questId} not found`);
  }

  const previous = db.quests[foundIndex];
  const updatedQuest: QuestObject = {
    ...previous,
    ...questObject,
    dateCreated: previous.dateCreated ?? questObject.dateCreated,
    createdBy: previous.createdBy ?? questObject.createdBy,
    dateUpdated: new Date().toISOString(),
  };

  db.quests[foundIndex] = updatedQuest;
  await _saveChannelDatabase(channelId, db);
  return updatedQuest;
}

async function startChannelQuest(channelId: string, questId: string, userId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkUserId(userId.toString());

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  if (quest.startedBy) {
    throw new Error(`Quest ${questId} is already started by user ${quest.startedBy}`);
  }
  quest.startedBy = userId;
  quest.dateStarted = new Date().toISOString();

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function stopChannelQuest(channelId: string, questId: string, userId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkUserId(userId.toString());

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  if (!quest.startedBy) {
    throw new Error(`Quest ${questId} is not started`);
  }

  quest.startedBy = null;
  quest.dateStarted = null;

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function completeChannelQuest(channelId: string, questId: string, userId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkUserId(userId.toString());

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  quest.dateCompleted = new Date().toISOString();
  quest.completedBy = userId;

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function deleteChannelQuest(channelId: string, questId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  // Soft delete: keep quest in list so it can be undeleted later
  quest.dateDeleted = new Date().toISOString();

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function addTagToChannelQuest(channelId: string, questId: string, tagObject: { tag: string }): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkTagObject(tagObject);

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  if (!quest.tags) {
    quest.tags = [];
  }

  const newTag = tagObject.tag.toLowerCase();
  if (quest.tags.includes(newTag)) {
    throw new Error(`Tag ${newTag} already exists in quest ${questId}`);
  }

  quest.tags.push(newTag);
  quest.dateUpdated = new Date().toISOString();

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function removeTagFromChannelQuest(channelId: string, questId: string, tagObject: { tag: string }): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);
  _checkTagObject(tagObject);

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  if (!quest.tags) {
    throw new Error(`No tags found in quest ${questId}`);
  }

  const tagToRemove = tagObject.tag.toLowerCase();
  quest.tags = quest.tags.filter((tag) => tag !== tagToRemove);
  quest.dateUpdated = new Date().toISOString();

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function undeleteChannelQuest(channelId: string, questId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);
  quest.dateDeleted = null;

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function uncompleteChannelQuest(channelId: string, questId: string): Promise<QuestObject> {
  _checkChannelId(channelId);
  _checkQuestId(questId);

  const db = await _loadChannelDatabase(channelId);
  const quest = _findQuestOrThrow(db, questId);

  quest.dateCompleted = null;
  quest.completedBy = null;

  await _saveChannelDatabase(channelId, db);
  return quest;
}

async function resetDailyQuests() {
  const channels = await getChannelsIds();
  const quests = [];
  for (let i = 0; i < channels.length; i++) {
    const channel = channels[i];
    const channelQuestsReseted = await resetChannelDailyQuests(channel);
    quests.push(...channelQuestsReseted);
  }
  return quests;
}

async function resetChannelDailyQuests(channelId: string): Promise<QuestObject[]> {
  _checkChannelId(channelId);

  const db = await _loadChannelDatabase(channelId);
  const resetedQuests: QuestObject[] = [];

  db.quests.forEach((quest) => {
    if (!quest.daily) {
      return;
    }

    quest.daily = false;
    quest.dateUpdated = new Date().toISOString();
    resetedQuests.push(quest);
  });

  await _saveChannelDatabase(channelId, db);
  return resetedQuests;
}

export {
  getChannelsIds,
  getChannelQuestById,
  getChannelQuests,
  getChannelPublicQuests,
  getChannelPlayerQuests,
  addChannelQuest,
  updateChannelQuest,
  startChannelQuest,
  stopChannelQuest,
  completeChannelQuest,
  uncompleteChannelQuest,
  deleteChannelQuest,
  undeleteChannelQuest,
  addTagToChannelQuest,
  removeTagFromChannelQuest,
  resetChannelDailyQuests,
  resetDailyQuests,
  addPlayerToQuest,
  removePlayerFromQuest,
};

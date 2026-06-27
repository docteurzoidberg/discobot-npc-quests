import BotApplication, { helpers } from 'drz-ts-botapplication';
import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction, AutocompleteInteraction, CacheType, Channel, User as DiscordUser } from 'discord.js';
import { NpcQuestsApiClient } from 'npc-quests-api-client';
import type { QuestObject } from '@shared/QuestObject';
import type { UserSettings } from '@shared/User';

const API_URL = process.env.API_URL || '';
const apiClient = new NpcQuestsApiClient({ baseUrl: API_URL });

const api = {
  getUserSettings: (userId: number) => apiClient.getUserSettings(userId),
  setUserSettings: (userId: number, settings: UserSettings) => apiClient.setUserSettings(userId, settings),
  getChannelsWithQuests: () => apiClient.listChannelsWithQuests(),
  getChannelQuests: (channelId: string) => apiClient.listQuests(channelId),
  getChannelQuestById: (channelId: string, questId: string) => apiClient.getQuest(channelId, questId),
  createChannelQuest: (channelId: string, quest: Omit<QuestObject, 'id'> | any) => apiClient.createQuest(channelId, quest),
  updateChannelQuest: (channelId: string, questId: string, quest: Partial<QuestObject>) => apiClient.updateQuest(channelId, questId, quest),
  startChannelQuest: (channelId: string, questId: string, userId: number) => apiClient.startQuest(channelId, questId, userId),
  stopChannelQuest: (channelId: string, questId: string, userId: number) => apiClient.stopQuest(channelId, questId, userId),
  completeChannelQuest: (channelId: string, questId: string, userId: number) => apiClient.completeQuest(channelId, questId, userId),
  uncompleteChannelQuest: (channelId: string, questId: string) => apiClient.uncompleteQuest(channelId, questId),
  undeleteChannelQuest: (channelId: string, questId: string) => apiClient.undeleteQuest(channelId, questId),
  deleteChannelQuest: (channelId: string, questId: string) => apiClient.deleteQuest(channelId, questId),
  addPlayerToQuest: (channelId: string, questId: string, userId: number) => apiClient.addPlayer(channelId, questId, userId),
  removePlayerFromQuest: (channelId: string, questId: string, userId: number) => apiClient.removePlayer(channelId, questId, userId),
  addTagToQuest: (channelId: string, questId: string, tag: string) => apiClient.addTag(channelId, questId, tag),
  removeTagFromQuest: (channelId: string, questId: string, tag: string) => apiClient.removeTag(channelId, questId, tag),
};
import * as dalle from '../lib/openai-dall-e';
import * as tppt from '../lib/tppt-api';

const getTime = (date?: string | null): number => (date ? new Date(date).getTime() : 0);

type QuestIdChoice = { name: string; value: string };
type ChannelChoice = { name: string; value: string };
type UserChoice = { name: string; value: string };

//emojis

//calendar emoji
//📅
//exclamation emoji
//❗️
//lock emoji
//🔒
//plus emoji
//➕
//check emoji
//✅

const commands = new SlashCommandBuilder()
  .setName('quest')
  .setDescription('Gère les quêtes !')

  //add
  .addSubcommand((subcommand) =>
    subcommand
      .setName('create')
      .setDescription('Ajouter une quête')
      .addStringOption((option) =>
        option
          .setName('title')
          .setDescription('Titre de la quête')
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName('description')
          .setDescription('Description de la quête')
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName('give')
          .setDescription('Récompenses ?')
          .setRequired(false)
      )
      .addStringOption((option) =>
        option
          .setName('icon')
          .setDescription("URL de l'icone ?")
          .setRequired(false)
      )
      .addStringOption((option) =>
        option
          .setName('image')
          .setDescription("URL de l'image ?")
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('private')
          .setDescription('Quête privée ?')
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('daily')
          .setDescription('Quête journalière ?')
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('repeat')
          .setDescription('Quête répétable ?')
          .setRequired(false)
      )
  )

  //update
  .addSubcommand((subcommand) =>
    subcommand
      .setName('update')
      .setDescription('Modifier une quête')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
      .addStringOption((option) =>
        option.setName('title').setDescription('Titre de la quête')
      )
      .addStringOption((option) =>
        option.setName('description').setDescription('Description de la quête')
      )
      .addStringOption((option) =>
        option.setName('give').setDescription('Récompense(s) ?')
      )
      .addStringOption((option) =>
        option.setName('image').setDescription("URL de l'image ?")
      )
      .addStringOption((option) =>
        option.setName('icon').setDescription("URL de l'icone ?")
      )
      .addBooleanOption((option) =>
        option
          .setName('private')
          .setDescription('Quête privée ?')
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('daily')
          .setDescription('Quête journalière ?')
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('repeat')
          .setDescription('Quête répétable ?')
          .setRequired(false)
      )
  )

  //delete
  .addSubcommand((subcommand) =>
    subcommand
      .setName('delete')
      .setDescription('Supprimer une quête de la liste')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  //undelete
  .addSubcommand((subcommand) =>
    subcommand
      .setName('undelete')
      .setDescription("Annuler la suppression d'une quête")
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  //list
  .addSubcommand((subcommand) =>
    subcommand
      .setName('list')
      .setDescription('Lister les quêtes du channel/thread')
      .addChannelOption((option) =>
        option
          .setName('channel')
          .setDescription(
            'Choisir un autre channel/thread que celui de la commande')
          .setRequired(false))
      .addUserOption((option) =>
        option
          .setName('user')
          .setDescription('Filter par nom du joueur')
          .setRequired(false)
        //.setAutocomplete(true)
      )
      .addStringOption((option) =>
        option
          .setName('tag')
          .setDescription('Filtrer par tag/catégorie')
          .setRequired(false)
          .setAutocomplete(true)
      )
      .addBooleanOption((option) =>
        option
          .setName('others')
          .setDescription('Afficher les quetes des autres ?')
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('show')
          .setDescription('Afficher la liste dans le channel ?')
          .setRequired(false)
      )
  )

  //preview
  .addSubcommand((subcommand) =>
    subcommand
      .setName('preview')
      .setDescription('Afficher la quête en privé')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
      .addChannelOption((option) =>
        option
          .setName('channel')
          .setDescription(
            'Choisir un autre channel/thread que celui de la commande'
          )
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('full')
          .setDescription('Afficher en mode detaillé ?')
          .setRequired(false)
      )
  )
  //show
  .addSubcommand((subcommand) =>
    subcommand
      .setName('show')
      .setDescription('Afficher la quête publiquement')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
      .addChannelOption((option) =>
        option
          .setName('channel')
          .setDescription(
            'Choisir un autre channel/thread que celui de la commande'
          )
          .setRequired(false)
      )
      .addBooleanOption((option) =>
        option
          .setName('full')
          .setDescription('Afficher en mode detaillé ?')
          .setRequired(false)
      )
  )

  //complete
  .addSubcommand((subcommand) =>
    subcommand
      .setName('complete')
      .setDescription('Terminer une quête')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  //uncomplete
  .addSubcommand((subcommand) =>
    subcommand
      .setName('uncomplete')
      .setDescription("Annuler la fin d'une quête")
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  //start
  .addSubcommand((subcommand) =>
    subcommand
      .setName('start')
      .setDescription('Démarrer une quête')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  //stop
  .addSubcommand((subcommand) =>
    subcommand
      .setName('stop')
      .setDescription('Arrêter une quête')
      .addStringOption((option) =>
        option
          .setName('id')
          .setDescription('ID de la quête')
          .setRequired(true)
          .setAutocomplete(true)
      )
  )

  // tags group
  .addSubcommandGroup((group) =>
    group
      .setName('tag')
      .setDescription('Gestion des tags/catégories')

      // add tag
      .addSubcommand((subcommand) =>
        subcommand
          .setName('add')
          .setDescription('Ajout un tag/catégorie a une quête')
          .addStringOption((option) =>
            option
              .setName('id')
              .setDescription('ID de la quête')
              .setRequired(true)
              .setAutocomplete(true)
          )
          .addStringOption((option) =>
            option
              .setName('tag')
              .setDescription('Tag/catégorie')
              .setRequired(true)
              .setAutocomplete(true)
          )
      )

      // remove tag
      .addSubcommand((subcommand) =>
        subcommand
          .setName('remove')
          .setDescription("Supprime un tag/catégorie d'une quête")
          .addStringOption((option) =>
            option
              .setName('id')
              .setDescription('ID de la quête')
              .setRequired(true)
              .setAutocomplete(true)
          )
          .addStringOption((option) =>
            option
              .setName('tag')
              .setDescription('Tag/catégorie')
              .setRequired(true)
              .setAutocomplete(true)
          )
      )

      // list tags
      .addSubcommand((subcommand) =>
        subcommand.setName('list').setDescription('Liste les tags/catégories')
      )
  )

  // settings group
  .addSubcommandGroup((group) =>
    group
      .setName('settings')
      .setDescription('Gestion des paramètres')
      .addSubcommand((subcommand) =>
        subcommand
          .setName('list')
          .setDescription('Affiche les paramètres utilisateur')
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_create')
          .setDescription(
            "Active/désactive l'annonce de création de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_update')
          .setDescription(
            "Active/désactive l'annonce de modification de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_start')
          .setDescription(
            "Active/désactive l'annonce de démarrage d'une quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_stop')
          .setDescription(
            "Active/désactive l'annonce de fin/pause d'une quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_complete')
          .setDescription(
            "Active/désactive l'annonce de validation de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_uncomplete')
          .setDescription(
            "Active/désactive l'annonce d'annulation de validation de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_delete')
          .setDescription(
            "Active/désactive l'annonce de suppression de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('announce_undelete')
          .setDescription(
            "Active/désactive l'annonce d'annulation de suppression de quête publique"
          )
          .addBooleanOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('public_name')
          .setDescription('Définir le nom affiché hors discord')
          .addStringOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('public_avatar')
          .setDescription("Définir l'avatar affiché hors discord")
          .addStringOption((option) =>
            option.setName('value').setDescription('Valeur')
          )
      )
  )

  // players group
  .addSubcommandGroup((group) =>
    group
      .setName('player')
      .setDescription('Gestion des joueurs')
      .addSubcommand((subcommand) =>
        subcommand.setName('list').setDescription('Liste les joueurs')
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('add')
          .setDescription('Ajoute un joueur sur une quête')
          .addStringOption((option) =>
            option
              .setName('id')
              .setDescription('ID de la quête')
              .setRequired(true)
              .setAutocomplete(true)
          )
          .addUserOption((option) =>
            option.setName('player').setDescription('Joueur').setRequired(true)
          )
      )
      .addSubcommand((subcommand) =>
        subcommand
          .setName('remove')
          .setDescription('Retire un joueur dune quête')
          .addStringOption((option) =>
            option
              .setName('id')
              .setDescription('ID de la quête')
              .setRequired(true)
              .setAutocomplete(true)
          )
          .addUserOption((option) =>
            option.setName('player').setDescription('Joueur').setRequired(true)
          )
      )
  );

const separatorLine = '----------------------------------------';

const _formatTag = (tag) => `🏷*${tag.toLocaleUpperCase()}*`;

const _formatTags = (tags) => {
  return tags.map((tag) => _formatTag(tag)).join(' ');
};

const _formatQuestId = (questId) => {
  return `**${helpers.toFullWidthString(questId)}**`;
};

const _formatQuestListItem = (quest: QuestObject) => {
  //add <> to urls in title  and description to prevent embed
  let title = helpers.preventEmbed(quest.title);
  let tagsArray = quest.tags || [];

  //replace empty with 'Sans titre'
  if (title === '') {
    title = '*Sans titre*';
  }

  const showId = true; //todo
  const questId = showId ? `${_formatQuestId(quest.id)}` : '';

  const questCompleted = quest.dateCompleted ? '☑' : '☐';
  const questPrivate = quest.private ? '🔒' : '';
  //const questWeekly = quest.weekly ? '📆' : '';
  const questDaily = quest.daily ? '📅' : '';
  const questRepeat = quest.repeat ? '🔄' : '';

  const questMembers = (quest.players || []).length > 1 ? ' 👥' : '';

  // strike through if completed
  const striked = quest.dateCompleted ? '~~' : '';
  const tagsText = tagsArray.length > 0 ? ` ${_formatTags(tagsArray)}` : '';

  return `${questId} ${questCompleted} ${striked}[${title}]${tagsText}${striked} ${questPrivate}${questMembers}${questDaily}${questRepeat}`;
};

const _formatQuestTitle = (title: string) => {
  let questTitle = title || '';
  //if empty title, use "Sans titre"
  if (questTitle === '') {
    questTitle = '*Sans titre*';
  }
  return `[${helpers.preventEmbed(questTitle)}]`;
};

//format user settings for display in message
/*
Annoncer:
✅ **Création**
❌ **Modification**
❌ **Validation**
❌ **Annulation de validation**
❌ **Suppression**
❌ **Annulation de suppression**
Public:
**Nom**: John Zoidberg
**Avatar**: <https://cdn.discordapp.com/avatars/123456789012345678/123456789012345678.png>
*/
const _formatSettings = (settings: UserSettings | null | undefined) => {
  if (!settings) return 'Aucun paramètre';
  const announceCreate = settings.ANNOUNCE_CREATE ? '✅' : '❌';
  const announceUpdate = settings.ANNOUNCE_UPDATE ? '✅' : '❌';
  const announceStart = settings.ANNOUNCE_START ? '✅' : '❌';
  const announceStop = settings.ANNOUNCE_STOP ? '✅' : '❌';
  const announceComplete = settings.ANNOUNCE_COMPLETE ? '✅' : '❌';
  const announceUncomplete = settings.ANNOUNCE_UNCOMPLETE ? '✅' : '❌';
  const announceDelete = settings.ANNOUNCE_DELETE ? '✅' : '❌';
  const announceUndelete = settings.ANNOUNCE_UNDELETE ? '✅' : '❌';
  const announceSettingsText = `Annoncer:\n${announceCreate} **Création**\n${announceUpdate} **Modification**\n${announceStart} **Demarrage**\n${announceStop} **Arrêt**\n${announceComplete} **Validation**\n${announceUncomplete} **Annulation de validation**\n${announceDelete} **Suppression**\n${announceUndelete} **Annulation de suppression** `;
  const publicSettingsText = `Public:\n**Nom**: ${settings.PUBLIC_NAME}\n**Avatar**: ${settings.PUBLIC_AVATAR}`;
  return `${announceSettingsText}\n\n${publicSettingsText}`;
};
//format quest for display in autocomplete prompt
/* XX Titre */
const _formatAutocompleteQuest = (quest: QuestObject): QuestIdChoice => {
  let questTitle = quest.title || '';
  //if empty title, use "Sans titre"
  if (questTitle === '') {
    questTitle = '*Sans titre*';
  }
  const title = helpers.preventEmbed(questTitle);
  return {
    name: `${quest.id} ${title}`,
    value: quest.id.toLocaleUpperCase(),
  };
};

const _formatAutocompleteChannel = (channel: Channel): ChannelChoice => {
  const anyChannel = channel as any;
  const channelName: string = typeof anyChannel.name === 'string' ? anyChannel.name : anyChannel.id;
  const short = channelName.length > 24 ? channelName.substring(0, 21) + '...' : channelName;
  return { name: `#${short}`, value: anyChannel.id };
};

const _formatAutocompleteUser = (user: DiscordUser): UserChoice => ({ name: user.username, value: user.id });

const amap = async <T, U>(arr: T[], fun: (v: T) => Promise<U>): Promise<U[]> => Promise.all(arr.map(async (v) => fun(v)));

const _getUserName = async (
  app: BotApplication,
  interaction: ChatInputCommandInteraction | AutocompleteInteraction,
  userNameOrId: string | number | null | undefined
): Promise<string> => {
  const unknown = 'Utilisateur inconnu';
  if (userNameOrId == null) return unknown;
  const str = String(userNameOrId);
  if (/^[0-9]+$/.test(str)) {
    try {
      const guild = await app.client.guilds.fetch(interaction.guildId);
      const member = await guild.members.fetch(str);
      if (!member) {
        app.logger.error('user not in guild: ' + str);
        return unknown;
      }
      return member.nickname || member.user.username;
    } catch {
      return unknown;
    }
  }
  return str;
};

const _getUserTag = async (
  app: BotApplication,
  interaction: ChatInputCommandInteraction | AutocompleteInteraction,
  userNameOrId: string | number | null | undefined
): Promise<string> => {
  const unknown = 'Utilisateur inconnu';
  if (userNameOrId == null) return unknown;
  const str = String(userNameOrId);
  if (/^[0-9]+$/.test(str)) {
    try {
      const guild = await app.client.guilds.fetch(interaction.guildId);
      const member = await guild.members.fetch(str);
      if (!member) {
        app.logger.error('user not in guild: ' + str);
        return unknown;
      }
      return `<@${member.id}>`;
    } catch {
      return unknown;
    }
  }
  return str;
};

const _getUserNames = async (
  app: BotApplication,
  interaction: ChatInputCommandInteraction | AutocompleteInteraction,
  usersOrIds: (string | number)[] = []
): Promise<string[]> => amap(usersOrIds, async (userNameOrId) => _getUserName(app, interaction, userNameOrId));

const _getUserTags = async (
  app: BotApplication,
  interaction: ChatInputCommandInteraction | AutocompleteInteraction,
  usersOrIds: (string | number)[] = []
): Promise<string[]> => amap(usersOrIds, async (userNameOrId) => _getUserTag(app, interaction, userNameOrId));

const _generateDallePrompt = (title: string, description: string, channelName: string): string => {
  //const prompt `draw a top-down pixel art character, in the style of a rpg game who is on a quest called \'\'\'${title}\'\'\' in the quest line name '''${channelName}''' with this description: \'\'\'${description}'''.`;


  //remove '[Q]' from channel name
  const channel = channelName.replace('[Q]', '');


  if (description !== '')
    return `imagine un personnage de jeu rpg en style pixel-art vue top-down, qui est en train d'accomplir la quête intitulée  \'\'\'${title}\'\'\' dans la série de quête nommée '''${channel}''' avec cette description: \'\'\'${description}'''.`;

  return `imagine un personnage de jeu rpg en style pixel-art vue top-down, qui est en train d'accomplir la quête intitulée  \'\'\'${title}\'\'\' dans la série de quête nommée '''${channel}'''.`;
};

const _generateQuestEmbedShort = async (
  app: BotApplication,
  interaction: ChatInputCommandInteraction,
  quest: QuestObject
) => {
  let title = helpers.preventEmbed(quest.title) || '*Sans titre*';
  let description = quest.description || '*Aucune description*';
  let icon = quest.icon || '';
  let image = quest.image || '';
  const playersIds: (string | number)[] = (quest.players || []).map(p => (p as any).id ?? p);
  let players = playersIds;

  const options: Array<string> = [];
  if (quest.private) options.push('🔒 privée');
  if (quest.daily) options.push('📅 journalière');
  if (quest.repeat) options.push('🔁 répétable');
  //if (players.length > 1) options.push('👥 groupe');

  const createdByUser: string | number | null = quest.dateCreated && quest.createdBy != null ? quest.createdBy : null;
  const completedByUser: string | number | null = quest.dateCompleted && quest.completedBy != null ? quest.completedBy : null;
  const startedbyUser: string | number | null = quest.dateStarted && quest.startedBy != null ? quest.startedBy : null;

  //completed = green, started = blue, other = color from id
  const color = quest.dateCompleted
    ? 0x00ff00
    : quest.dateStarted
      ? 0x0000ff
      : parseInt(helpers.colorFromId(quest.id).replace('#', ''), 16);

  //completed or stared or created by user
  const footerUser = completedByUser != null
    ? await _getUserName(app, interaction, completedByUser)
    : startedbyUser != null
      ? await _getUserName(app, interaction, startedbyUser)
      : await _getUserName(app, interaction, createdByUser);

  const footerStatus =
    (quest.dateCompleted && completedByUser) ? '✅ accompli par' :
      (quest.dateStarted && startedbyUser) ? '🔥 commencé par' :
        '⭐ créée par';

  const footerOptions = options.join(' ') + '\n';

  const descriptionPlayerEmoji = players.length > 1 ? '👥' : '👤';
  const userTags = await _getUserTags(app, interaction, playersIds);
  const descriptionPlayers = userTags.join(', ');


  description = `${description}\n\n${descriptionPlayerEmoji} ${descriptionPlayers}`;
  const footerPlayers = '';

  //const footerPlayers =
  //  players.length > 1
  //    ? `👤 ${_getUserNames(app, players).join(', ')}\n`
  //   : '';

  const footer = `${footerOptions}${footerPlayers}${footerStatus} ${footerUser}`;

  const timestamp =
    quest.dateCompleted != null
      ? helpers.parseDate(quest.dateCompleted)
      : (quest.dateStarted ? helpers.parseDate(quest.dateStarted) : helpers.parseDate(quest.dateCreated));

  const msgEmbed = new EmbedBuilder()
    .setTitle(`[${title}]`)
    .setDescription(description)
    .setColor(color)
    .setFooter({ text: footer })
    .setTimestamp(timestamp);

  if (icon !== '') {
    msgEmbed.setThumbnail(icon);
  } else if (image !== '') {
    msgEmbed.setThumbnail(image);
  }
  app.logger.debug(msgEmbed);
  return msgEmbed;
};

const _generateQuestEmbed = async (app: BotApplication, interaction: ChatInputCommandInteraction, quest: QuestObject) => {
  const emojiDaily = '📅';
  const emojiRepeat = '🔁';
  const emojiCompleted = '✅';
  const emojiStarted = '🔥';
  const emojiCreated = '✎';
  const emojiGive = '🎁';
  const emojiPrivate = '🔒';
  const emojiGroup = '👥';

  let title = helpers.preventEmbed(quest.title) || '*Sans titre*';
  let description = helpers.preventEmbed(quest.description) || '*Aucune description*';
  let image = quest.image || '';
  let icon = quest.icon || '';
  let give = quest.give || '';
  const playersIdsFull: (string | number)[] = (quest.players || []).map(p => (p as any).id ?? p);
  let players = await _getUserTags(app, interaction, playersIdsFull);

  //completed = green, started = blue, other = color from id
  const color = quest.dateCompleted
    ? 0x00ff00
    : quest.dateStarted
      ? 0x0000ff
      : parseInt(helpers.colorFromId(quest.id).replace('#', ''), 16);

  const createdBy = quest.createdBy || '';
  const completedBy = quest.completedBy || '';
  const startedBy = quest.startedBy || '';

  let createdByUser: string | number | null = createdBy || null;
  if (createdByUser == null && playersIdsFull.length > 0) createdByUser = playersIdsFull[0];
  let completedByUser: string | number | null = completedBy || null;
  let startedByUser: string | number | null = startedBy || null;


  //TODO: utiliser createdBy / completedBy
  const footerUser = quest.dateCompleted && completedByUser != null
    ? await _getUserName(app, interaction, completedByUser)
    : quest.dateStarted && startedByUser != null
      ? await _getUserName(app, interaction, startedByUser)
      : await _getUserName(app, interaction, createdByUser);

  const footerStatus = quest.dateCompleted && completedByUser != null
    ? `${emojiCompleted} Accompli par`
    : quest.dateStarted && startedByUser != null
      ? `${emojiStarted} Commencé par`
      : `${emojiCreated} Crée par`;

  const footerPrivate = quest.private ? ' ' + emojiPrivate : '';

  const footer = `${footerStatus} ${footerUser}${footerPrivate}`;

  const timestamp =
    quest.dateCompleted
      ? helpers.parseDate(quest.dateCompleted)
      : quest.dateStarted
        ? helpers.parseDate(quest.dateStarted)
        : helpers.parseDate(quest.dateCreated);

  const msgEmbed = new EmbedBuilder()
    .setTitle(`[${title}]`)
    .setDescription(description)
    //.addField('Donne', give, true)
    //.addField('Points', points, true)
    //.addField('Joueurs', players.join(', '), true)
    .setColor(color)
    .setFooter({ text: footer })
    .setTimestamp(timestamp);

  let descriptionMsg = `**Description**\n${description}`;

  if (quest.dateCreated && createdByUser != null) {
    const userTag = await _getUserTag(app, interaction, createdByUser);
    //console.log('userTag', userTag);
    msgEmbed.addFields({
      name: 'Créée',
      value: `${helpers.formatEmbedFieldDate(quest.dateCreated)} par ${userTag}`,
      inline: false,
    });
  }

  if (quest.dateCompleted && completedByUser != null) {
    const userTag = await _getUserTag(app, interaction, completedByUser);
    //console.log('userTag', userTag);
    msgEmbed.addFields({
      name: 'Accomplie',
      value: `${helpers.formatEmbedFieldDate(quest.dateCompleted)} par ${userTag}`,
      inline: false,
    });
  }

  if (quest.dateStarted && startedByUser != null) {
    const userTag = await _getUserTag(app, interaction, startedByUser);
    //console.log('userTag', userTag);
    msgEmbed.addFields({
      name: 'Commencée',
      value: `${helpers.formatEmbedFieldDate(quest.dateStarted)} ${userTag}`,
      inline: false,
    });
  }

  //add field players
  if (players.length > 1) {
    msgEmbed.addFields({
      name: 'Joueurs',
      value: `${players.join(', ')}`,
      inline: false,
    });
  }

  const questOptions: Array<string> = [];
  if (quest.daily) questOptions.push(`${emojiDaily} Quête journalière`);
  if (quest.private) questOptions.push(`${emojiPrivate} Quête privée`);
  if (quest.repeat) questOptions.push(`${emojiRepeat} Quête répétable`);
  if (players.length > 1) questOptions.push(`${emojiGroup} Quête de groupe`);
  if (questOptions.length > 0) {
    msgEmbed.addFields({
      name: 'Options',
      value: `${questOptions.join(' ')}`,
    });
  }

  //quest image => image is not empety else icon if not empty else nothing?
  //TODO: reflechir images/icones
  const embedImage = image !== '' ? image : icon !== '' ? icon : '';
  if (embedImage !== '') {
    msgEmbed.setImage(embedImage);
  }

  //const embedIcon = icon !== '' ? icon : '';
  //if (embedIcon !== '') {
  //  msgEmbed.setThumbnail(embedIcon);
  //}

  msgEmbed.setDescription(descriptionMsg);
  app.logger.debug(msgEmbed);
  return msgEmbed;
};

async function commandAdd(app: BotApplication, interaction: ChatInputCommandInteraction) {

  app.logger.debug('commandAdd, cache may crash');
  const userName = app.client.users.cache.get(interaction.user.id).username; //TODO: check if user exists

  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const channelName = (interaction.channel as any)?.name ?? 'unknown-channel';
  const title = interaction.options.getString('title');
  const description = interaction.options.getString('description');
  let image = interaction.options.getString('image') || '';
  let icon = interaction.options.getString('icon') || '';
  let give = interaction.options.getString('give') || '';
  const isPrivate = interaction.options.getBoolean('private') || false;
  const daily = interaction.options.getBoolean('daily') || false;
  const repeat = interaction.options.getBoolean('repeat') || false;

  let deferred = false;

  //Autogen images with dall-e?
  if (app.opts?.appConfig?.USE_DALLE && (image === '' || icon === '')) {

    let tpptUrl = "";
    let prompt = "";

    try {
      prompt = await dalle.getPromptWithGpt(title || '', description || '', channelName);
      //check if response containe 'PROMPT:' and use default prompt if not
      if (!prompt.includes('PROMPT:')) {
        throw new Error('Réponse prompt invalide: ' + prompt);
      }
      //remove 'PROMPT:' from prompt
      prompt = prompt.replace('PROMPT:', '');
    } catch (error: any) {
      app.logger.error('Erreur lors de la génération du prompt avec GPT-3. Utilisation du prompt par défaut');
      app.logger.debug(error.message);
      prompt = _generateDallePrompt(title || '', description || '', channelName);
    }

    app.logger.debug(prompt);

    //take long time so tell discord
    deferred = true;
    interaction.deferReply({ ephemeral: true });

    try {
      const dalleImage = await dalle.getDallEImage(prompt);
      if (!dalleImage) {
        throw new Error('gpt-image n\'a renvoyé aucune image');
      }
      app.logger.debug(`image générée: ${dalleImage.length} octets`);
      try {
        //uploads to tppt
        tpptUrl = await tppt.dalle2tppt(dalleImage);
        app.logger.debug(tpptUrl);
      } catch (tpptError: unknown) { // Specify the type of 'tpptError' as 'Error'
        app.logger.error('Erreur lors de l\'upload de l\'image sur tppt');
        app.logger.debug((tpptError as Error).message); // Type assertion to specify the type of 'tpptError'
      }
    } catch (dalleError: unknown) {
      app.logger.error('Erreur lors de la génération de l\'image avec DALL-E');
      app.logger.debug((dalleError as Error).message); // Type assertion to specify the type of 'dalleError'
    }

    if (image === '') {
      image = tpptUrl;
    }
    if (icon === '') {
      icon = tpptUrl;
    }
  }

  //TODO: validation ?
  const quest: Partial<QuestObject> & { players: { id: number }[] } = {
    createdBy: Number(userId),
    title: title || '',
    description: description || '',
    image: image,
    icon: icon,
    give: give,
    daily: daily,
    repeat: repeat,
    private: isPrivate,
    players: [{ id: Number(userId) }],
  };

  try {
    app.logger.info(
      `Ajout d'une quête ${_formatQuestTitle(
        title || ''
      )} dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );
    const newQuest = await api.createChannelQuest(channelId, quest);
    app.logger.debug(newQuest);
    if (!deferred) {
      interaction.reply({
        content: `Quête ${_formatQuestTitle(quest.title || '')} ajoutée ! (ID: ${newQuest.id})`,
        ephemeral: true,
      });
    } else {
      interaction.editReply({
        content: `Quête ${_formatQuestTitle(quest.title || '')} ajoutée ! (ID: ${newQuest.id})`,
      });
    }
  } catch (error: any) {
    app.logger.error('Erreur lors de la commande add');
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandUpdate(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelAny: any = interaction.channel as any;
  const channelName: string = channelAny?.name ?? 'unknown-channel';
  const channelId: string = channelAny?.id ?? interaction.channelId;

  //required
  const id = interaction.options.getString('id');

  //optional
  const title = interaction.options.getString('title') || false;
  const description = interaction.options.getString('description') || false;
  const give = interaction.options.getString('give') || false;
  const image = interaction.options.getString('image') || false;
  const icon = interaction.options.getString('icon') || false;
  const isPrivate = interaction.options.getBoolean('private');
  const daily = interaction.options.getBoolean('daily');
  const repeat = interaction.options.getBoolean('repeat');

  const optionnalNull = (value) => {
    switch (value) {
      case 'null':
      case 'rien':
      case 'none':
      case '-':
        return '';
      default:
        return value;
    }
  };

  try {
    app.logger.info(
      `Modification de la quête [${id}] dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );

    //only provide fields which are not false
    //const quest = {};
    const quest = await api.getChannelQuestById(channelId, id!);
    if (title !== false) {
      quest.title = title;
    }
    if (description !== false) {
      quest.description = description;
    }
    if (give !== false) {
      quest.give = optionnalNull(give);
    }
    if (image !== false) {
      quest.image = optionnalNull(image);
    }
    if (icon !== false) {
      quest.icon = optionnalNull(icon);
    }

    if (isPrivate != null) quest.private = isPrivate;
    if (daily != null) quest.daily = daily;
    if (repeat != null) (quest as any).repeat = repeat;

    const updatedQuest = await api.updateChannelQuest(channelId, id!, quest);
    app.logger.debug(updatedQuest);
    interaction.reply({ content: `Quête [${id}] modifiée !`, ephemeral: true });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande update`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandShow(app: BotApplication, interaction: ChatInputCommandInteraction, ephemeral = true) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  //const channelName = interaction.channel.name;
  const id = interaction.options.getString('id');
  //const channelId = interaction.options.getChannel('channel') || interaction.channelId;
  const full = interaction.options.getBoolean('full') || false;
  const short = !full;

  const channel = interaction.options.getChannel('channel') || false;

  let channelId = interaction.channelId;
  let channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';

  if (channel !== false) {
    channelId = (channel as any).id;
    channelName = (channel as any).name ?? 'unknown-channel';
  }

  const inChannelMsg = ` (de ${helpers.formatChannelName(channelName)})`;
  const inChannelTagMsg = ` (de ${channel.toString()})`;

  try {
    app.logger.info(
      `Affichage de la quête [${id}]${inChannelMsg} dans ${helpers.formatChannelName(
        (interaction.channel as any)?.name ?? 'unknown-channel'
      )} par ${helpers.formatUsername(userName)} ` +
      (ephemeral === true ? '(en privé)' : '(en public)')
    );
    const quest = await api.getChannelQuestById(channelId, id!);

    app.logger.debug(quest);
    const msg = short
      ? ''
      : `${interaction.member} souhaite vous montrer cette quête${inChannelTagMsg}:`;
    const embed = short
      ? await _generateQuestEmbedShort(app, interaction, quest)
      : await _generateQuestEmbed(app, interaction, quest);
    await interaction.reply({
      content: msg,
      embeds: [embed],
      ephemeral: ephemeral === true,
    });
  } catch (error: any) {
    app.logger.error(
      'Erreur lors de la commande ' + (ephemeral ? 'info' : 'show')
    );
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandList(app: BotApplication, interaction: ChatInputCommandInteraction) {

  const userName = app.client.users.cache.get(interaction.user.id).username;

  const channel = interaction.options.getChannel('channel') || false;

  let channelId = interaction.channelId;
  let channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';

  //options
  const byuser = interaction.options.getString('user') || false;
  const bytag = interaction.options.getString('tag') || false;
  const bychannel = channel ? channel.id : false;
  const show = interaction.options.getBoolean('show') || false;

  const ephemeral = show === true ? false : true;

  if (bychannel !== false) {
    const channel = app.client.channels.cache.find(
      (channel) => channel.id === bychannel
    );
    if (channel.partial) await channel.fetch();
    channelId = bychannel;
    channelName = channel.name;
  }

  try {
    app.logger.info(
      `Liste des quêtes de ${helpers.formatChannelName(
        channelName
      )} demandée par ${helpers.formatUsername(userName)}`
    );

    //api call
    const questsAll = await api.getChannelQuests(channelId);

    //filter deleted
    const quests = questsAll.filter((quest) => !quest.dateDeleted);
    app.logger.debug(quests);

    //response message text
    let msg = '';

    //no quests?
    if (quests.length === 0) {
      msg = `Aucune quête dans <#${channelId}> !`;
    } else {
      msg =
        `Liste des quêtes de <#${channelId}>:\n` +
        separatorLine +
        '\n' +
        quests.map((quest) => `${_formatQuestListItem(quest)}\n`).join('');
    }
    //response message
    interaction.reply({
      content: msg,
      ephemeral: ephemeral,
    });
  } catch (error: any) {
    app.logger.error('Erreur lors de la commande ' + 'list', error);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandStart(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelId = interaction.channelId;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const questId = interaction.options.getString('id')!;
  try {
    app.logger.info(
      `Démarrage de la quête [${questId}] demandée dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );

    //api call parralel
    //const quest = await api.getChannelQuestById(channelId, questId);
    //const userSettings = await api.getUserSettings(interaction.user.id);
    const [quest, userSettings] = await Promise.all([
      api.getChannelQuestById(channelId, questId),
      api.getUserSettings(Number(interaction.user.id)),
    ]);

    //inconnu
    if (quest === undefined) {
      interaction.reply({
        content: `Quête [${questId}] introuvable !`,
        ephemeral: true,
      });
      return;
    }

    //déjà completee
    if (quest.dateCompleted) {
      interaction.reply({
        content: `Quête [${questId}] déjà complétée !`,
        ephemeral: true,
      });
      return;
    }


    const startedQuest = await api.startChannelQuest(channelId, questId, Number(userId));
    app.logger.debug(startedQuest);

    const isPrivate = (quest as any).private || (userSettings as any)?.ANNOUNCE_COMPLETE === false;
    if (isPrivate) {
      //private -> reponse en privé
      interaction.reply({
        content: `Quête ${_formatQuestId(quest.id)} ${_formatQuestTitle(
          startedQuest.title
        )} démarée !`,
        ephemeral: true,
      });
    } else {
      //public -> reponse dans le channel ou a été lancé la commande
      interaction.reply({
        content: `${interaction.member} a démarré la quête:`,
        embeds: [
          await _generateQuestEmbedShort(app, interaction, startedQuest),
        ],
      });
    }
  }
  catch (error: any) {
    app.logger.error('Erreur lors de la commande start');
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandStop(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelId = interaction.channelId;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const questId = interaction.options.getString('id')!;
  try {
    app.logger.info(
      `Arrêt de la quête [${questId}] demandée dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );

    //api call parralel
    //const quest = await api.getChannelQuestById(channelId, questId);
    //const userSettings = await api.getUserSettings(interaction.user.id);
    const [quest, userSettings] = await Promise.all([
      api.getChannelQuestById(channelId, questId),
      api.getUserSettings(Number(interaction.user.id)),
    ]);

    //inconnu
    if (quest === undefined) {
      interaction.reply({
        content: `Quête [${questId}] introuvable !`,
        ephemeral: true,
      });
      return;
    }

    //déjà completee
    if (quest.dateCompleted) {
      interaction.reply({
        content: `Quête [${questId}] déjà complétée !`,
        ephemeral: true,
      });
      return;
    }

    //pas demarrée
    if (!quest.dateStarted) {
      interaction.reply({
        content: `Quête [${questId}] non démarrée !`,
        ephemeral: true,
      });
      return;
    }

    const stoppedQuest = await api.stopChannelQuest(channelId, questId, Number(userId));
    app.logger.debug(stoppedQuest);

    const isPrivate = (quest as any).private || (userSettings as any)?.ANNOUNCE_STOP === false;
    if (isPrivate) {
      //private -> reponse en privé
      interaction.reply({
        content: `Quête ${_formatQuestId(quest.id)} ${_formatQuestTitle(
          stoppedQuest.title
        )} arrêtée !`,
        ephemeral: true,
      });
    } else {
      //public -> reponse dans le channel ou a été lancé la commande
      interaction.reply({
        content: `${interaction.member} a arrêté la quête:`,
        embeds: [
          await _generateQuestEmbedShort(app, interaction, stoppedQuest),
        ],
      });
    }
  }
  catch (error: any) {
    app.logger.error('Erreur lors de la commande stop');
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandComplete(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelId = interaction.channelId;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const questId = interaction.options.getString('id')!;
  try {
    app.logger.info(
      `Validation de la quête [${questId}] demandée dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );

    //api call parralel
    //const quest = await api.getChannelQuestById(channelId, questId);
    //const userSettings = await api.getUserSettings(interaction.user.id);
    const [quest, userSettings] = await Promise.all([
      api.getChannelQuestById(channelId, questId),
      api.getUserSettings(Number(interaction.user.id)),
    ]);

    //inconnu
    if (quest === undefined) {
      interaction.reply({
        content: `Quête [${questId}] introuvable !`,
        ephemeral: true,
      });
      return;
    }

    //deja completée et pas répétable
    if ((quest as any).dateCompleted && !(quest as any).repeat) {
      const canCompleteMsg = (quest as any).daily ? "(aujourd'hui)" : '';
      interaction.reply({
        content: `Quête [${questId}] déjà terminée ${canCompleteMsg}!`,
        ephemeral: true,
      });
      return;
    }

    const completedQuest = await api.completeChannelQuest(channelId, questId, Number(userId));
    app.logger.debug(completedQuest);

    //private or no annouce = reply to user. else to channel

    const isPrivate = (quest as any).private || (userSettings as any)?.ANNOUNCE_COMPLETE === false;
    if (isPrivate) {
      //private -> reponse en privé
      interaction.reply({
        content: `Quête ${_formatQuestId(quest.id)} ${_formatQuestTitle(
          completedQuest.title
        )} terminée !`,
        ephemeral: true,
      });
    } else {
      //public -> reponse dans le channel ou a été lancé la commande
      interaction.reply({
        content: `${interaction.member} a terminé une quête !`,
        embeds: [
          await _generateQuestEmbedShort(app, interaction, completedQuest),
        ],
      });
    }
  } catch (error: any) {
    app.logger.error('Erreur lors de la commande complete');
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandDelete(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const channelId = interaction.channelId;
  const id = interaction.options.getString('id')!;
  try {
    app.logger.info(
      `Suppression de la quête [${id}] dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );
    const deletedQuest = await api.deleteChannelQuest(channelId, id);
    app.logger.debug(deletedQuest);
    interaction.reply({
      content: `Quête ${_formatQuestId(id)} ${_formatQuestTitle(
        deletedQuest.title
      )} supprimée !`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande delete`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandUncomplete(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const channelId = interaction.channelId;
  const id = interaction.options.getString('id')!;
  try {
    app.logger.info(
      `Invalidation de la quête [${id}] dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );
    const uncompletedQuest = await api.uncompleteChannelQuest(channelId, id);
    app.logger.debug(uncompletedQuest);
    interaction.reply({
      content: `Quête ${_formatQuestId(id)} ${_formatQuestTitle(
        uncompletedQuest.title
      )} invalidée !`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande uncomplete`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandUndelete(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  const channelName: string = (interaction.channel as any)?.name ?? 'unknown-channel';
  const channelId = interaction.channelId;
  const id = interaction.options.getString('id');
  try {
    app.logger.info(
      `Annulation de la suppression de la quête [${id}] dans ${helpers.formatChannelName(
        channelName
      )} par ${helpers.formatUsername(userName)}`
    );
    const undeletedQuest = await api.undeleteChannelQuest(channelId, id!);
    app.logger.debug(undeletedQuest);
    interaction.reply({
      content: `Quête ${_formatQuestId(id)} ${_formatQuestTitle(
        undeletedQuest.title
      )} restaurée !`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande undelete`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

/* Autocomplete Methods */

async function autocompleteGetAllQuestIds(app: BotApplication, interaction: AutocompleteInteraction) {
  const quests = await api.getChannelQuests((interaction.channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });
  return quests.map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetStartableQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channel = (interaction.options as any).getChannel?.('channel') || interaction.channel;
  const quests = await api.getChannelQuests(channel.id);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });
  return quests
    .filter((quest) =>
      (quest.dateDeleted === null || quest.dateDeleted === undefined) &&
      (quest.dateStarted === null || quest.dateStarted === undefined) &&
      (quest.dateCompleted === null || quest.dateCompleted === undefined))
    .map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetStoppableQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const quests = await api.getChannelQuests((interaction.channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });
  return quests
    .filter((quest) =>
      (quest.dateDeleted === null || quest.dateDeleted === undefined) &&
      (quest.dateStarted !== null && quest.dateStarted !== undefined)
    )
    .map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetDeletableQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channel = interaction.channel;
  const quests = await api.getChannelQuests((channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b): number => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });
  return quests
    .filter(
      (quest) => quest.dateDeleted === undefined || quest.dateDeleted === null
    )
    .map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetDeletedQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channel = interaction.channel;
  const quests = await api.getChannelQuests((channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });
  return quests
    .filter((quest) => quest.dateDeleted)
    .map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetCompletableQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channel = interaction.channel;
  const quests = await api.getChannelQuests((channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime((b as any).dateCreated) - getTime((a as any).dateCreated);
  });

  //function to check if daily quest is obsolete (more than 1 day old)
  const isCompletedDailyQuestObsolete = (quest) => {
    if (!quest.daily) return false;
    if (!quest.dateCompleted) return false;
    const dateCompleted = new Date(quest.dateCompleted);
    const dateCompletedDay = dateCompleted.getDate();
    const dateNow = new Date();
    const dateNowDay = dateNow.getDate();
    return dateNowDay - dateCompletedDay > 0;
  };

  return quests
    .filter(
      (quest) =>
        (quest.dateDeleted === null || quest.dateDeleted === undefined) &&
        (
          quest.dateCompleted === undefined ||
          quest.dateCompleted === null ||
          quest.repeat ||
          isCompletedDailyQuestObsolete(quest)
        )
    )
    .map((quest) => _formatAutocompleteQuest(quest));
}

async function autocompleteGetCompletedQuestIds(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channel = interaction.channel;
  const quests = await api.getChannelQuests((channel as any)?.id ?? interaction.channelId);
  //sort by most recent first
  quests.sort((a, b) => {
    return getTime(b.dateCreated) - getTime(a.dateCreated);
  });
  return quests
    .filter((quest) =>
      (quest.dateDeleted !== null && quest.dateDeleted !== undefined) &&
      (quest.dateCompleted !== undefined && quest.dateCompleted !== null)
    )
    .map((quest) => _formatAutocompleteQuest(quest));
}

//return all current interaction guild 's channels with at least one quest
async function autocompleteGetAllChannelsWithQuests(
  app: BotApplication,
  interaction: AutocompleteInteraction
) {
  const channelsIdWithQuests = await api.getChannelsWithQuests();
  const channels = channelsIdWithQuests.map(async (channelId) => {
    const channel = app.client.channels.cache.get(channelId);
    if (channel.partial) {
      await channel.fetch();
    }
    return _formatAutocompleteChannel(channel);
  });
  return channels;
}

/* Command Methods */

async function commandSettingsAnnounceCreate(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_CREATE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_CREATE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set ANNOUNCE_CREATE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceUpdate(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_UPDATE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_UPDATE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.user.username
      } set ANNOUNCE_UPDATE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceComplete(
  app: BotApplication,
  interaction: ChatInputCommandInteraction
) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_COMPLETE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_COMPLETE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set ANNOUNCE_COMPLETE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceStart(
  app: BotApplication,
  interaction: ChatInputCommandInteraction
) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_START = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_START mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set ANNOUNCE_START setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceStop(
  app: BotApplication,
  interaction: ChatInputCommandInteraction
) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_STOP = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_STOP mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set ANNOUNCE_STOP setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}


async function commandSettingsAnnounceUncomplete(
  app: BotApplication,
  interaction: ChatInputCommandInteraction
) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_UNCOMPLETE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_UNCOMPLETE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.user.username
      } set ANNOUNCE_UNCOMPLETE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceDelete(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_DELETE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_DELETE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.user.username
      } set ANNOUNCE_DELETE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsAnnounceUndelete(
  app: BotApplication,
  interaction: ChatInputCommandInteraction
) {
  const value = interaction.options.getBoolean('value');
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.ANNOUNCE_UNDELETE = value ?? false;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre ANNOUNCE_UNDELETE mis à jour sur ${(value ?? false)
        .toString()
        .toLocaleUpperCase()}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set ANNOUNCE_UNDELETE setting to ${(value ?? false).toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsPublicName(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const value = interaction.options.getString('value') || '';
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.PUBLIC_NAME = value;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre PUBLIC_NAME mis à jour sur ${value}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set PUBLIC_NAME setting to ${value.toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsPublicAvatar(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const value = interaction.options.getString('value') || '';
  try {
    const settings = (await api.getUserSettings(Number(interaction.user.id))) as any;
    settings.PUBLIC_AVATAR = value;
    await api.setUserSettings(Number(interaction.user.id), settings as Record<string, unknown>);
    interaction.reply({
      content: `Paramètre PUBLIC_AVATAR mis à jour sur ${value}!`,
      ephemeral: true,
    });
    const loggerMsg = `User ${interaction.member
      } set PUBLIC_AVATAR setting to ${value.toString().toLocaleUpperCase()}`;
    app.logger.info(loggerMsg);
  } catch (error) {
    app.logger.error(error);
  }
}

async function commandSettingsList(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userName = app.client.users.cache.get(interaction.user.id).username;
  try {
    app.logger.info(
      `Liste des paramètres de ${helpers.formatUsername(userName)}`
    );
    const settings = await api.getUserSettings(Number(interaction.user.id));
    //TODO: format settings
    interaction.reply({
      content: `Paramètres de ${helpers.formatUsername(
        userName
      )} : ${_formatSettings(settings || {})}`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande settings list`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandPlayerAdd(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const userName = app.client.users.cache.get(userId).username;
  const player = interaction.options.getUser('player', true)!;
  const questId = interaction.options.getString('id', true)!;
  try {
    app.logger.info(
      `Ajout du joueur ${helpers.formatUsername(
        player.username
      )} à la quête ${questId} par ${helpers.formatUsername(userName)}`
    );
    const quest = await api.addPlayerToQuest(channelId, questId, Number(player.id));
    app.logger.debug(quest);

    interaction.reply({
      content: `Joueur ${helpers.formatUsername(player.username)} ajouté à la quête ${questId}!`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande player add`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

async function commandPlayerRemove(app: BotApplication, interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const userName = app.client.users.cache.get(userId).username;
  const player = interaction.options.getUser('player', true)!;
  const questId = interaction.options.getString('id', true)!;
  try {
    app.logger.info(
      `Retrait du joueur ${helpers.formatUsername(
        player.username
      )} de la quête ${questId} par ${helpers.formatUsername(userName)}`
    );
    const quest = await api.removePlayerFromQuest(
      channelId,
      questId,
      Number(player.id)
    );
    interaction.reply({
      content: `Joueur ${helpers.formatUsername(player.username)} retiré de la quête ${questId}!`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande player remove`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
}

const commandTagAdd = async (app: BotApplication, interaction: ChatInputCommandInteraction) => {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const userName = app.client.users.cache.get(userId).username;
  const tag = interaction.options.getString('tag', true)!;
  const questId = interaction.options.getString('id', true)!;
  try {
    app.logger.info(
      `Ajout du tag ${tag} à la quête ${questId} par ${helpers.formatUsername(
        userName
      )}`
    );
    const quest = await api.addTagToQuest(channelId, questId, tag);
    interaction.reply({
      content: `Tag ${tag} ajouté à la quête ${questId}!`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande tag add`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
};

const commandTagRemove = async (app: BotApplication, interaction: ChatInputCommandInteraction) => {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const userName = app.client.users.cache.get(userId).username;
  const tag = interaction.options.getString('tag', true)!;
  const questId = interaction.options.getString('id', true)!;
  try {
    app.logger.info(
      `Retrait du tag ${tag} de la quête ${questId} par ${helpers.formatUsername(
        userName
      )}`
    );
    const quest = await api.removeTagFromQuest(channelId, questId, tag);
    app.logger.debug(quest);
    interaction.reply({
      content: `Tag ${tag} retiré de la quête ${questId}!`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande tag remove`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
};

const commandTagList = async (app: BotApplication, interaction: ChatInputCommandInteraction) => {
  const userId = interaction.user.id;
  const channelId = interaction.channelId;
  const userName = app.client.users.cache.get(userId).username;
  const questId = interaction.options.getString('id', true)!;
  try {
    app.logger.info(
      `Liste des tags de la quête ${questId} par ${helpers.formatUsername(
        userName
      )}`
    );
    const quest = await api.getChannelQuestById(channelId, questId);
    const tags = (quest as any)?.tags ?? [];
    app.logger.debug(tags);
    interaction.reply({
      content: `Tags de la quête ${questId} : ${tags.join(', ')}`,
      ephemeral: true,
    });
  } catch (error: any) {
    app.logger.error(`Erreur lors de la commande tag list`);
    app.logger.debug(error.message);
    app.logger.debug(error.stack);
  }
};

/* Module exports */

module.exports = {
  data: commands,
  async execute(app: BotApplication, interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();
    const commandgroup = interaction.options.getSubcommandGroup();
    app.logger.debug(
      `Commande ${subcommand}${commandgroup != null ? ` (du groupe ${commandgroup})` : ''
      } lancée par ${interaction.user.username}`
    );
    switch (commandgroup) {
      case null:
        switch (subcommand) {
          case 'create':
            return await commandAdd(app, interaction);
          case 'update':
            return await commandUpdate(app, interaction);
          case 'preview':
            return await commandShow(app, interaction, true);
          case 'show':
            return await commandShow(app, interaction, false);
          case 'list':
            return await commandList(app, interaction);
          //case 'showlist':
          //  return await commandList(app, interaction, false);
          case 'start':
            return await commandStart(app, interaction);
          case 'stop':
            return await commandStop(app, interaction);
          case 'complete':
            return await commandComplete(app, interaction);
          case 'uncomplete':
            return await commandUncomplete(app, interaction);
          case 'delete':
            return await commandDelete(app, interaction);
          case 'undelete':
            return await commandUndelete(app, interaction);
          default:
            interaction.reply({
              content: `Désolé mais, la commande ${subcommand} n'existe pas ou n'est pas encore implementée :(`,
              ephemeral: true,
            });
        }
        return;
      case 'player':
        switch (subcommand) {
          case 'add':
            return await commandPlayerAdd(app, interaction);
          case 'remove':
            return await commandPlayerRemove(app, interaction);
          default:
            interaction.reply({
              content: `Désolé mais, la commande ${commandgroup} ${subcommand} n'existe pas ou n'est pas encore implementée :(`,
              ephemeral: true,
            });
        }
        return;
      case 'tag':
        switch (subcommand) {
          case 'add':
            return await commandTagAdd(app, interaction);
          case 'remove':
            return await commandTagRemove(app, interaction);
          case 'list':
            return await commandTagList(app, interaction);
          default:
            interaction.reply({
              content: `Désolé mais, la commande ${commandgroup} ${subcommand} n'existe pas ou n'est pas encore implementée :(`,
              ephemeral: true,
            });
        }
        return;
      case 'settings':
        switch (subcommand) {
          case 'list':
            return await commandSettingsList(app, interaction);
          case 'announce_create':
            return await commandSettingsAnnounceCreate(app, interaction);
          case 'announce_update':
            return await commandSettingsAnnounceUpdate(app, interaction);
          case 'announce_start':
            return await commandSettingsAnnounceStart(app, interaction);
          case 'announce_stop':
            return await commandSettingsAnnounceStop(app, interaction);
          case 'announce_complete':
            return await commandSettingsAnnounceComplete(app, interaction);
          case 'announce_delete':
            return await commandSettingsAnnounceDelete(app, interaction);
          case 'announce_undelete':
            return await commandSettingsAnnounceUndelete(app, interaction);
          case 'announce_uncomplete':
            return await commandSettingsAnnounceUncomplete(app, interaction);
          case 'public_name':
            return await commandSettingsPublicName(app, interaction);
          case 'public_avatar':
            return await commandSettingsPublicAvatar(app, interaction);
          default:
            interaction.reply({
              content: `Désolé mais, la commande ${commandgroup} ${subcommand} n'existe pas ou n'est pas encore implementée :(`,
              ephemeral: true,
            });
        }
        return;
      default:
        interaction.reply({
          content: `Désolé mais, le groupe de commande ${commandgroup} n'existe pas ou n'est pas encore implementée :(`,
          ephemeral: true,
        });
        return;
    }
  },
  async autocomplete(app: BotApplication, interaction: AutocompleteInteraction) {
    const focusedOption = interaction.options.getFocused(true);
    const subcommand = interaction.options.getSubcommand();
    let choices: any[] = [];
    switch (focusedOption.name) {
      case 'id':
        if (subcommand === 'undelete') {
          choices = await autocompleteGetDeletedQuestIds(app, interaction);
        } else if (subcommand === 'uncomplete') {
          choices = await autocompleteGetCompletedQuestIds(app, interaction);
        } else if (subcommand === 'complete') {
          choices = await autocompleteGetCompletableQuestIds(app, interaction);
        } else if (subcommand === 'start') {
          choices = await autocompleteGetStartableQuestIds(app, interaction);
        } else if (subcommand === 'stop') {
          choices = await autocompleteGetStoppableQuestIds(app, interaction);
        } else if (subcommand === 'delete') {
          choices = await autocompleteGetDeletableQuestIds(app, interaction);
        } else {
          choices = await autocompleteGetDeletableQuestIds(app, interaction);
        }
        break;
      default:
        break;
    }
    const filtered = choices.filter((choice: any) => {
      //return only choices that name property contains the value. case insensitive
      return (
        choice.name.toLowerCase().indexOf(focusedOption.value.toLowerCase()) >
        -1
      );
    });
    await interaction.respond(filtered);
  },
};

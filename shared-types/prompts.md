# Prompts for Shared Types

- Use `QuestObject`, `User`, and `UserSettings` from the `npc-quests-shared-types` package wherever possible.
- `userId` is a string (Discord snowflake) everywhere. All dates are ISO strings.
- Quests support soft delete with `dateDeleted` and can be undeleted.

Examples
- Import types in API routes/services and in the bot.
- In tests, import the same types to ensure consistency with runtime behavior.

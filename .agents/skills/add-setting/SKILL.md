---
name: add-setting
description: 新增或修改 Settings 字段的流程. 覆盖 schema, 默认值, 范围, 持久化, 设置界面, 文案和守卫测试.
---

# add-setting

按以下顺序修改设置. 数值项和枚举项都要让类型守卫覆盖到.

## 1. Schema 和默认值

在 `apps/cli/src/settings/schema.ts` 更新:

- `Settings` 类型.
- `DEFAULT_SETTINGS`.
- 文档解析, 白名单重建和默认值规则.
- 数值项的 `SETTING_LIMITS`, 或枚举项的合法值.

只有破坏性结构变化才增加 `CURRENT_SCHEMA_VERSION`. 新增可选字段按默认值接受, 不写迁移.

## 2. 文案

先在 `apps/cli/src/i18n/types.ts` 增加标签, 说明或选项键, 再同步三份 catalog. 数值单位放在 `apps/cli/src/lib/format.ts`, 不放进 catalog.

## 3. 设置界面

在 `apps/cli/src/commands/Settings/hooks/useSettings.ts` 增加 `SETTING_ITEMS` 条目和当前值显示逻辑. 枚举用 `Record<枚举类型, MessageKey>` 保证新增值时必须补文案.

UI 只更新 `useSettingsStore`, 不直接写文件. 持久化由 `settingsPersistence` 合并保存.

## 4. 守卫测试

更新:

- `apps/cli/tests/stores/useSettingsStore.test.ts` 的字段覆盖用例, 让 `settingsEqual()` 和 `settingsPatch()` 识别新字段.
- 数值项的边界覆盖用例.
- `apps/cli/tests/settings/schema.test.ts` 和 `apps/cli/tests/settings/file.test.ts` 的文档解析, 写盘和版本判断用例.
- `apps/cli/tests/commands/Settings/index.test.tsx` 的分组顺序和显示文案.

## 5. 文档和验证

更新 `AGENTS.md` 的设置约定和 `docs/adr/0003-settings-persistence.md` 的受影响决策, 然后运行 `.agents/skills/verify/SKILL.md`.

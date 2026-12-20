---
name: release
description: 发布新版本的流程. 覆盖版本递增, release commit 和 tag, 推送, GitHub Release 与 npm Trusted publishing.
---

# release

## 1. 发布前检查

确认当前分支和目标版本, 工作树只包含要发布的改动. 运行 `.agents/skills/verify/SKILL.md`.

## 2. 创建版本 commit 和 tag

```bash
pnpm release
```

脚本会检查 `apps/cli/package.json` 没有未提交改动, 递增 patch/minor/major, 创建 `chore(release): v<version>` commit 和 `v<version>` tag. 默认不推送.

## 3. 推送

确认分支和 tag 后推送:

```bash
git push origin <branch> <tag>
```

## 4. CI 发布

tag 推送触发 `.github/workflows/release.yml`:

- 校验 tag 与 `apps/cli/package.json` 版本一致.
- 运行 `fmt:check`, `lint:check`, `typecheck`, `test` 和 `build`.
- 运行 `node apps/cli/dist/main.mjs --version` 冒烟.
- 创建 GitHub Release, 上传 `leek-box-cli-<tag>.mjs` 和 `SHA256SUMS`.
- 通过 npm Trusted publishing 发布, 已存在同版本时跳过.

## 5. 发布后核对

确认 GitHub Release 附件, npm 版本和 provenance. 如果 tag 与 package 版本不一致, 修正版本后重新打 tag, 不要复用错误的发布 tag.

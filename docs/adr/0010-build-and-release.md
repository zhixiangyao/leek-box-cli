# 0010. 构建与发布

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

发布物是单个可执行 `.mjs` 文件. 它要在 Node 终端里保留颜色和可执行权限, 发布流程则要避免把无关改动带进版本 commit, 并防止 tag 与 package 版本不一致.

## 决策

- Vite 以 `platform: 'node'` 打包到单个 `apps/cli/dist/main.mjs`, Node 内置模块保持 external, 关闭代码分割并在文件头加 shebang.
- 解析条件使用 Node 的一组 conditions. 默认的 browser 条件会让 chalk 的 supports-color 选中 browser 实现, 在 Node 里通过 `navigator.userAgent` 检测终端, 导致颜色级别恒为 0.
- 构建后由本地插件把 `apps/cli/dist/main.mjs` 改为 0755.
- `apps/cli/scripts/release.tsx` 只递增 `apps/cli/package.json` 版本, 创建 release commit 和 tag, 默认不推送. 这样版本 commit 只包含版本字段, 推送动作由用户确认.
- tag 推送触发 `.github/workflows/release.yml`. workflow 先校验 tag 与 `apps/cli/package.json` 版本一致, 再执行格式, lint, 类型, 测试, 构建和 `--version` 冒烟.
- 发布附件包含 `leek-box-cli-<tag>.mjs` 和 `SHA256SUMS`.
- npm 发布使用 Trusted publishing 的 OIDC 凭据和 `--provenance`, 不注入长期 token. 已存在同版本时跳过发布.
- `engines` 和 `packageManager` 固定 Node 与 pnpm 的最低版本, 与 README 环境要求同步更新.
- 仓库使用 pnpm workspaces + turbo. `apps/cli` 是唯一应用, `plugins/oxlint-plugin-comment` 是本地 Oxlint 插件, 共享依赖版本固定在根目录 `pnpm-workspace.yaml` 的 catalog 中.
- `dev`, `mock`, `preview` 和 `release` 通过 `pnpm --filter` 直接运行, 不经过 turbo. turbo 不转发交互式终端输入, 包装后 CLI 收不到 `q`, `esc` 和方向键.
- `pnpm install` 的 postinstall 构建 plugins. 修改插件源码后运行 `pnpm build:plugins`, 并重启正在运行的 lint 或编辑器集成, 因为 Oxlint 在启动时加载插件.
- 应用发布使用 `pnpm publish`, 让 pnpm 把 `catalog:` 和 `workspace:` 协议转换成实际版本. 不在应用包里保留根工作区相对路径.

## 影响

- 修改构建条件, 产物名或版本字段时同步发布 workflow 和 README.
- 发布前仍需跑完整验证, 不能只依赖 release 脚本的版本检查.

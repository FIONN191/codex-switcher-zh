# Codex Switcher 中文版（基于 v0.2.25）

基于上游项目 **[Lampese/codex-switcher](https://github.com/Lampese/codex-switcher)** `v0.2.25`（提交 `af097ff`）本地汉化的简体中文版，保留全部上游功能与 MIT 协议，内置实时中英切换开关，并针对本地构建关闭了上游自动更新。

> 英文原版说明请参阅 [README.md](./README.md)。本项目非 OpenAI 官方产品。

## 主要改动

- **默认简体中文 + 实时中英切换**：
  - 新增 [`src/lib/i18n.ts`](src/lib/i18n.ts)，默认界面语言为 `简体中文`（持久化至 `localStorage`）。
  - 在 **右上角 `⋮` 菜单 → 设置 → 界面语言** 中可随时切换 `简体中文` / `English`，主窗口与托盘弹窗会即时同步。
- **全面界面汉化**：
  - 主窗口、账号卡片、排序/搜索、添加账号弹窗、精简文本导入导出弹窗、关闭/重开 Codex 确认弹窗、Dock 行为询问弹窗。
  - 设置弹窗、用量统计面板、额度重置次数明细弹窗、会话恢复面板、更新状态提示与托盘弹窗。
  - 本地化日期时间格式（`zh-CN` / `en-US`）以及桌面文件选择框标题。
  - macOS 原生顶部菜单栏与托盘右键菜单固定为简体中文（`src-tauri/src/app_menu.rs`、`src-tauri/src/tray.rs`）。
- **关闭上游自动更新**：
  - 在 `src-tauri/tauri.conf.json` 设置 `createUpdaterArtifacts: false`，并在 `src/components/UpdateChecker.tsx` 停用上游自动更新检查，以免官方英文新版本覆盖本地汉化构建。

## 安装（macOS Apple Silicon）

从本仓库 [Releases](https://github.com/FIONN191/codex-switcher-zh/releases) 下载 `Codex-Switcher-zh-CN-0.2.25-zh.1-macOS-arm64.zip`：

1. 先退出正在运行的旧版 `Codex Switcher`。
2. 解压后将 `Codex Switcher.app` 拖入「应用程序」目录（如需保留原版，请先自行备份）。
3. 应用使用 **ad-hoc 本地临时签名，未经过 Apple 公证**。若首次打开提示“无法验证开发者”，可执行：
   ```bash
   xattr -cr "/Applications/Codex Switcher.app"
   ```
   或前往「系统设置 → 隐私与安全性」点击“仍要打开”。
4. 保留上游应用名称与 Bundle ID（`com.lampese.codex-switcher`），已有本地账号与配置可直接使用。

> 可在终端校验下载文件哈希：`shasum -a 256 -c SHA256SUMS.txt`

## 从源码构建

前置环境：Node.js / pnpm、Rust（`stable`）、Xcode Command Line Tools（macOS）。

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm build
cargo test --manifest-path src-tauri/Cargo.toml --release --lib
pnpm tauri build --bundles app
```

构建产物位于：
`src-tauri/target/release/bundle/macos/Codex Switcher.app`

安装到本地后如需通过 macOS 完整性校验，可执行 ad-hoc 重签名：

```bash
codesign --force --deep --sign - "/Applications/Codex Switcher.app"
codesign --verify --deep --strict "/Applications/Codex Switcher.app"
```

## 测试结果（基于 v0.2.25）

- 前端单元测试（`npm test`）：`32 passed / 0 failed / 1 skipped`（跳过 Linux 专用测试）。
- 后端单元测试（`cargo test --release --lib`）：`108 passed / 0 failed / 3 ignored`。

## 致谢与协议

感谢原作者 **[Lampese](https://github.com/Lampese)** 及 [codex-switcher 贡献者](https://github.com/Lampese/codex-switcher/graphs/contributors)。

本仓库沿用上游的 **MIT License**，详见 [LICENSE](./LICENSE)。

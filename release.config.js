/**
 * semantic-release 配置
 *
 * CI 所需 GitLab 变量：
 *   GITLAB_TOKEN  - 具有 api + write_repository 权限的 Personal Access Token
 */

/** @type {import('semantic-release').GlobalConfig} */
module.exports = {
  branches: ["main"],
  plugins: [
    // 1. 解析 Conventional Commits，决定版本号
    [
      "@semantic-release/commit-analyzer",
      {
        preset: "conventionalcommits",
        releaseRules: [
          { type: "feat", release: "minor" },
          { type: "fix", release: "patch" },
          { type: "perf", release: "patch" },
          { type: "revert", release: "patch" },
          { type: "docs", release: false },
          { type: "style", release: false },
          { type: "refactor", release: "patch" },
          { type: "test", release: false },
          { type: "build", release: false },
          { type: "ci", release: false },
          { type: "chore", release: false },
          { breaking: true, release: "major" },
        ],
      },
    ],

    // 2. 生成 Release Notes
    [
      "@semantic-release/release-notes-generator",
      {
        preset: "conventionalcommits",
        presetConfig: {
          types: [
            { type: "feat", section: "✨ Features" },
            { type: "fix", section: "🐛 Bug Fixes" },
            { type: "perf", section: "⚡ Performance" },
            { type: "refactor", section: "♻️ Refactors" },
            { type: "revert", section: "⏪ Reverts" },
          ],
        },
      },
    ],

    // 3. 更新 CHANGELOG.md
    [
      "@semantic-release/changelog",
      {
        changelogFile: "CHANGELOG.md",
      },
    ],

    // 4. 更新 package.json 版本号并提交 CHANGELOG
    [
      "@semantic-release/git",
      {
        assets: ["CHANGELOG.md", "package.json"],
        message:
          "chore(release): ${nextRelease.version}\n\n${nextRelease.notes}",
      },
    ],

    // 5. 在 GitLab 创建 Release 和 Tag
    [
      "@semantic-release/gitlab",
      {
        gitlabUrl: process.env.CI_SERVER_URL || "https://gitlab.com",
      },
    ],
  ],
};

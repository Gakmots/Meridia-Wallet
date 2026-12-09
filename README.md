<h1 align="center">Meridia Wallet</h1>

<div align="center">
  <img src="https://img.shields.io/badge/Version-1.21.4-blue" alt="Version 1.21.4" />&nbsp;
  <img src="https://img.shields.io/badge/Jupiter%20Baseline-v1.20.3-orange" alt="Jupiter Benchmark Version" />
</div>

<p align="center"><strong>Meridia Wallet</strong> 是一款受 Jupiter Wallet 启发的开源 Solana 自托管浏览器加密钱包。</p>

### 为什么做这个项目

Jupiter Wallet 是 Solana 社区中最熟悉的钱包之一，提供了优秀的 Solana 交易体验。然而它的闭源属性使得用户必须信任 Jupiter 的发布，并且缺少一些重要的功能，也疑似存在一些不良或者不安全的实现。

因此，我参考 Jupiter Wallet 的功能、用户界面和使用体验，借助 Codex 编写了 Meridia Wallet，它目前实现了几乎所有 Jupiter Wallet 提供的功能（除了 Jupiter ID 相关功能），并且会定期反向移植新功能（如果有）。

### 主要功能

- 管理 Solana 账户，通过 **Wallet Standard** 连接 DApp，审批并签署消息和交易。

- 恢复钱包时可导入 **12、15、18、21、24 词**的 BIP-39 助记词和可选 Passphrase。恢复时请输入创建钱包时使用的同一 Passphrase。

- 使用 **Jupiter RPC 和 API** 支持相关交易功能，内置的交易和跨链也默认使用 [Jup.ag](https://jup.ag/)。

- 在钱包设置中管理**可选的 Jupiter 数据分享**。关闭可选数据分享后，行情、报价和交易等功能仍会发出所需的服务请求。

- 更安全的生物识别解锁：Jupiter Wallet 似乎使用 WebAuthn 的 `userHandle` 派生封装密钥，这是一种典型的不安全实现，Meridia Wallet 使用 WebAuthn PRF 处理PassKey和生物识别解锁。[WebAuthn 规范](https://www.w3.org/TR/webauthn-3/#sctn-user-handle-contents)

- 包括但不仅限于 UI 界面、交易预览与处理逻辑、Auto Approve等等功能的一系列代码优化和安全性幕后升级。

- Firefox及其衍生浏览器的支持（计划中，已推迟——由于 Mozilla 反对实现 WebHID、WebUSB 等钱包所必需的功能，在现阶段无法进行 Firefox 适配，如果未来 Mozilla 在这方面有进展，我会重启移植尝试）。

### 特别说明

尽管 Jupiter Wallet 并不完美，但我仍然感谢 Jupiter 团队开发这个钱包，并提供诸多 Solana 交易基础设施，因此Meridia Wallet保留了可选开启的 Jupiter 数据共享和默认交易功能以作为鸣谢，同时支持这个社区的可持续发展。

Meridia Wallet 以 Jupiter Wallet 1.20.3 版本作为功能参照的基线，其最初的基本功能旨在开源地复刻 Jupiter Wallet 使用体验，但后续在此基础上引入了更多功能与安全增强，如果未来 Jupiter Wallet 更新了实用的功能，我会尽可能参照其行为进行反向移植，但是不会继续以维持 100% 相同的使用体验为目标（主要是出于保持代码整体的可维护性以及使用体验一致性的考虑）。

Meridia Wallet 参考 Jupiter Wallet 的版本号，目前在其次要版本号基础上 +2 迭代，补丁版本号将独立频繁迭代以提供最新的功能增强和安全保障，尽管这主要是为了实现与 Jupiter Wallet 对标的功能参考，但它也同时符合 SemVer 标准。

Meridia Wallet 的一部分新功能同时受到 Rabby Wallet 的启发，后者是一款出色的加密货币钱包，但是专为 Ethereum 以及 EVM 兼容链设计。

Meridia Wallet 是独立项目。Jupiter 商标、Jupiter Wallet 和 Jup.ag 属于 Block Raccoon S.A. 。Jupiter ID 和 Jupiter Card 不在本项目的功能范围内。

### 本地安装与测试

1. 下载并解压本仓库源码，找到包含 `manifest.json` 的目录。
2. 在 Chrome 打开 `chrome://extensions`，启用 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选中该目录。

使用 Node.js 22 或更新版本，在项目根目录运行离线测试。

```sh
npm ci
npm test
```

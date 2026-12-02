# Meridia Wallet 1.21.2

基于 Jupiter Wallet 1.20.3 安装包重构的 Chrome Manifest V3 自托管 Solana 扩展。原有账户管理、站点连接、签名、硬件账户分支以及 Jupiter 交易和资产界面继续使用。客户端保留第三方法币入金入口。

## 1.21.2 更新

- **Share analytics with Jupiter** 移到 **Settings → Preferences**，沿用同组的设置行样式，并移除了描述文字。
- ZIP 的根目录改为 `meridia-wallet`。

## 1.21.1 更新

- 解锁页使用顶部栏下方的可用高度，缩短欢迎内容和解锁控件之间的距离。窗口较矮时可滚动到密码解锁入口及忘记密码页的全部按钮。
- 工具栏弹窗和侧边栏右上角的文字均改为 **SOLANA WALLET By GAKMOTS**。

## 安装与升级

1. 解压 ZIP，找到包含 `manifest.json` 的 `meridia-wallet` 文件夹。
2. 在 Chrome 打开 `chrome://extensions`，启用开发者模式。
3. 全新安装时点击 **加载已解压的扩展程序** 并选择该文件夹。
4. 升级已有安装时，先备份钱包和单独保管的 BIP-39 Passphrase。将 `meridia-wallet` 内的文件覆盖到原扩展加载目录，例如之前的 `wallet-reconstruction`，再在扩展管理页点击 **重新加载**。把扩展加载自其他路径可能产生不同的扩展 ID 和存储空间。
5. 刷新已经打开并连接钱包的 DApp。Wallet Standard 的注册名称是 `Meridia`。仅识别旧名称的站点可能需要更新钱包列表。

加密账户格式向后兼容已有的钱包记录。从 1.20.3 升级时，旧版生物识别密钥封装会被移除。请先用钱包密码解锁，再到 **Settings → Biometric Unlock** 重新注册支持 PRF 的 Passkey。

## 导入 BIP-39 账户

通过 **Import an existing wallet → Seed Phrase** 可导入英文 BIP-39 词表的 **12、15、18、21 或 24 词**，并验证词表和校验和。可保留默认地址发现流程，或输入自定义的 Solana SLIP-0010 派生路径。

- **BIP-39 Passphrase (optional)** 对应生成该地址时使用的 BIP-39 Passphrase，与本地解锁钱包的密码相互独立。区分大小写并保留空格，Unicode 按 BIP-39 使用 NFKD 规范化。没有 Passphrase 时留空。
- 输入 Passphrase 预览地址，选择账户后在保存前手动再次确认。钱包会校验派生结果是否匹配选中的地址。Passphrase 账户只持久化加密的助记词、公开地址及派生信息。
- 第一次签名时在扩展弹窗手动输入正确的 Passphrase。验证通过后只在后台内存中使用 AES-GCM 加密缓存。手动锁定、自动锁定、重置或后台 worker 重启都会清除缓存。下次签名需重新输入。导出此类账户的密钥时，除钱包密码外还需单独输入 Passphrase。
- Auto Earn 和向 Jupiter Mobile 导出不支持 Passphrase 账户。可以通过手动导入同一助记词、Passphrase 和相应派生路径恢复这些账户或添加其他派生地址。

## Jupiter 遥测

**Settings → Preferences → Share analytics with Jupiter** 默认关闭。开启会向 Jupiter 提交可选的使用及诊断事件。关闭会停止后台和 UI 的 `/v1/collect` 上报，并清空待发送事件。签名事件不包含原始消息或交易载荷。

报价、余额、交易生成、模拟、地址风控、广播、Jupiter Sync 等功能仍会请求各自所需的上游服务。它们与可选分析上传分别控制。

## WebAuthn PRF

注册和解锁均要求认证器进行用户验证，并使用此凭证的 WebAuthn PRF 输出，通过 HKDF 派生用于封装钱包会话密钥的 AES-GCM 密钥。使用支持 PRF 的 Chrome 配置和平台认证器。不支持 PRF 时，请使用钱包密码。PRF 派生输出不持久化。

## 源码入口

| 路径 | 职责 |
| --- | --- |
| `src/background/service-worker.js` | 扩展消息、账户、审批、签名和广播 |
| `src/background/wallet-policy.js`、`src/background/vault-cipher.js` | 网页与扩展发送方校验、本地钱包加密 |
| `src/shared/bip39.js`、`src/background/passphrase-session.js` | BIP-39 规范化与派生、仅存在于内存的加密缓存 |
| `src/background/passphrase-popup.js`、`src/ui/passphrase.js` | 扩展内签名和导出时的 Passphrase 提示 |
| `src/ui/webauthn-prf.js`、`src/shared/passkey-prf.js` | WebAuthn PRF 注册与验证、密钥派生 |
| `src/shared/jupiter-telemetry.js` | 后台和 UI 共用的遥测授权与传输 |
| `src/content/bridge.js`、`src/provider/solana.js` | 网页消息转发、浏览器钱包 provider 和站点组件 |
| `src/ui/wallet-app.js`、`src/ui/shell.js` | 导入、审批、资产、交易及设置界面 |
| `popup.html`、`sidepanel.html`、`assets/meridian.css` | 扩展顶部栏、页面布局和解锁页样式 |

扩展直接运行 ZIP 中的 JavaScript，无需构建。上游安装包没有提供原始模块边界或 Source Map，核心 UI 和部分 SDK 仍为恢复后的 bundle。

后续改动优先复用现有组件与服务，把界面样式集中在对应的样式表。发布时同步更新扩展清单、npm 版本、应用内更新记录和本文件。

## 验证

使用 Node.js 22 或更高版本运行 `npm ci` 和 `npm test`。测试使用合成钱包、模拟 DOM、Chrome API 和远程响应。覆盖五种助记词长度、标准 BIP-39 派生、手动导入和签名、锁定后重输、遥测设置、旧 Passkey 退役、PRF 封装，以及原有 Wallet Standard 连接、签名和模拟广播。

1.21.1 使用 Chromium 和模拟锁定状态检查了弹窗和侧边栏。常规弹窗可完整显示生物识别和密码入口，较矮的侧边栏可滚动至底部控件。复查布局时，可锁定测试钱包，依次打开解锁页、密码表单和忘记密码页。

认证器、硬件钱包和生产链操作仍需在相应环境中验证。

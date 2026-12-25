import "./vendor/web-awesome.js";
import * as walletBindings from "./wallet-bindings.js";
import { startWalletApp } from "./startup.js";
import { createWalletApplication } from "./wallet-application.js";
import { createWalletRuntime } from "./wallet-runtime.js";

startWalletApp(createWalletApplication(createWalletRuntime(walletBindings)));

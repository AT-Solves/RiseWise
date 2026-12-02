import { memoryTarkaStore } from "../src/index.js";
import { tarkaStoreContract } from "./store-contract.js";

tarkaStoreContract("memoryTarkaStore", memoryTarkaStore);

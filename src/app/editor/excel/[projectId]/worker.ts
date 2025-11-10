/// <reference lib="webworker" />

/**
 * Univer Excel Worker Thread
 * Reference: @univer-원본/examples/src/sheets/worker.ts
 */

import { LocaleType, LogLevel, Univer } from '@univerjs/core';
import { UniverFormulaEnginePlugin } from '@univerjs/engine-formula';
import { UniverRPCWorkerThreadPlugin } from '@univerjs/rpc';
import { UniverSheetsPlugin } from '@univerjs/sheets';
import { UniverSheetsFilterPlugin } from '@univerjs/sheets-filter';
import { UniverRemoteSheetsFormulaPlugin } from '@univerjs/sheets-formula';

// Univer web worker is also a univer application.
const univer = new Univer({
  locale: LocaleType.EN_US,
  logLevel: LogLevel.VERBOSE,
});

univer.registerPlugins([
  [UniverSheetsPlugin, { onlyRegisterFormulaRelatedMutations: true }],
  [UniverFormulaEnginePlugin],
  [UniverRPCWorkerThreadPlugin],
  [UniverRemoteSheetsFormulaPlugin],
  [UniverSheetsFilterPlugin],
]);

declare let self: WorkerGlobalScope & typeof globalThis & { univer: Univer };
self.univer = univer;

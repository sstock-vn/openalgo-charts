import { type IndexedDbWidgetStorage, type IndexedDbWidgetStorageOptions, type OneKeyStore } from './storage.js';
/** The store `createIndexedDbWidgetStorage` builds (storage.ts), once this module has arrived. */
export declare function openIndexedDbStore(factory: IDBFactory, name: string, options: IndexedDbWidgetStorageOptions): IndexedDbWidgetStorage & OneKeyStore;
/** The store `defaultWidgetStore` hands every widget on the page (storage.ts), once this module has arrived. */
export declare function openPageDefault(factory: IDBFactory): OneKeyStore;

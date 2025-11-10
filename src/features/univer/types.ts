// Univer-related types

export interface UniverWorkbookData {
  id?: string;
  name?: string;
  sheetOrder?: string[];
  sheets?: Record<string, any>;
}

export interface UniverAPIInstance {
  createUniverSheet: (data?: Partial<UniverWorkbookData>) => void;
  dispose: () => void;
  getActiveWorkbook: () => any;
  exportXLSXBySnapshotAsync?: (data: any) => Promise<File>;
}

// A browser cannot write into a folder on its own: backups are downloaded instead.

export const hasFolders = false;
export const backupFolder = async (): Promise<string | null> => null;
export const chooseBackupFolder = async (): Promise<void> => {};
export const forgetBackupFolder = async (): Promise<void> => {};
export const saveToFolder = async (): Promise<void> => {};

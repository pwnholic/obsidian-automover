import { App } from 'obsidian';

/**
 * Safely creates a folder path recursively if it doesn't exist.
 */
export async function ensureFolderExists(app: App, path: string): Promise<void> {
	const parts = path.split('/').filter(p => p.length > 0);
	let currentPath = '';

	for (const part of parts) {
		currentPath = currentPath === '' ? part : `${currentPath}/${part}`;
		const existing = app.vault.getAbstractFileByPath(currentPath);
		if (!existing) {
			try {
				await app.vault.createFolder(currentPath);
			} catch (e) {
				console.error(`Clara: Failed to create folder ${currentPath}`, e);
			}
		}
	}
}

/**
 * Generates a unique path by appending a number if the file already exists.
 */
export function getUniquePath(app: App, path: string): string {
	let newPath = path;
	let counter = 1;
	const match = path.match(/(.*)\.([a-zA-Z0-9]+)$/);
	
	const basePath = match ? match[1] : path;
	const ext = match ? `.${match[2]}` : '';

	while (app.vault.getAbstractFileByPath(newPath)) {
		newPath = `${basePath} (${counter})${ext}`;
		counter++;
	}

	return newPath;
}
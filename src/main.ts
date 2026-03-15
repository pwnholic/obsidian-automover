import { Plugin, TFile, Notice, debounce, TAbstractFile } from 'obsidian';
import { ClaraSettings, DEFAULT_SETTINGS, ClaraSettingTab } from './settings';
import { evaluateRule } from './logic-engine';
import { SweepModal } from './triage-modal';
import { ensureFolderExists, getUniquePath } from './utils';

export default class ClaraPlugin extends Plugin {
	settings: ClaraSettings;
	
	// Track files currently being processed to prevent infinite loops
	processingFiles: Set<string> = new Set();

	async onload() {
		await this.loadSettings();

		this.addSettingTab(new ClaraSettingTab(this.app, this));

		// Sweep Mode Command
		this.addCommand({
			id: 'clara-sweep-inbox',
			name: 'Sweep Inbox (Triage)',
			hotkeys: [{ modifiers: ['Alt'], key: 'm' }],
			callback: () => {
				this.startSweepMode();
			}
		});

		// Debounced event listener for file changes
		const debouncedCheck = debounce((file: TFile) => {
			this.checkFileRules(file);
		}, 2000, true);

		this.registerEvent(
			this.app.metadataCache.on('changed', (file, data, cache) => {
				if (this.settings.enableAutoRouting) {
					debouncedCheck(file);
				}
			})
		);
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	async checkFileRules(file: TFile) {
		if (this.processingFiles.has(file.path)) return; // Prevent loops

		const cache = this.app.metadataCache.getFileCache(file);
		if (!cache) return;

		for (const rule of this.settings.rules) {
			try {
				const isMatch = evaluateRule(rule.condition, file, cache);
				if (isMatch) {
					await this.executeMove(file, rule.destination);
					break; // Stop after first match
				}
			} catch (e) {
				console.error(`Clara: Error evaluating rule "${rule.condition}"`, e);
			}
		}
	}

	async executeMove(file: TFile, destFolder: string) {
		// Vault Business Rules Checks
		if (destFolder.startsWith('projects')) {
			const projectCount = this.countFilesInFolder('projects');
			if (projectCount >= 3) {
				new Notice('Clara: Max 3 projects reached! Move to _incubator/ instead.');
				// Optional: auto-route to incubator or abort
				return;
			}
		}

		if (file.parent?.path === destFolder) {
			return; // Already in destination
		}

		this.processingFiles.add(file.path);

		try {
			await ensureFolderExists(this.app, destFolder);
			let newPath = `${destFolder}/${file.name}`;
			newPath = getUniquePath(this.app, newPath);

			await this.app.fileManager.renameFile(file, newPath);
			new Notice(`Clara: Moved to ${destFolder}`);

			// Business Rule: Auto-MOC trigger
			if (destFolder.startsWith('resources/')) {
				const resourceCount = this.countFilesInFolder(destFolder);
				if (resourceCount === 3) {
					new Notice(`Clara: Folder ${destFolder} has 3 notes. Consider creating a MOC!`);
					// Auto MOC logic can be expanded here
				}
			}

			// Templater hook (if templater is installed and user wants to trigger templates)
			// This can be triggered by calling a Templater command if needed
			// this.app.commands.executeCommandById('templater-obsidian:replace-in-file-commands');

		} catch (e) {
			console.error(`Clara: Error moving file`, e);
			new Notice(`Clara Error: Could not move file.`);
		} finally {
			// Remove from processing set after a short delay
			setTimeout(() => {
				// The path might have changed, so we might need to remove the new path too
				this.processingFiles.clear();
			}, 3000);
		}
	}

	countFilesInFolder(folderPath: string): number {
		const folder = this.app.vault.getAbstractFileByPath(folderPath);
		if (folder && 'children' in folder) {
			// @ts-ignore
			return folder.children.filter(f => f instanceof TFile && f.extension === 'md').length;
		}
		return 0;
	}

	startSweepMode() {
		// Find first file in inbox
		let inboxPath = this.settings.inboxFolder || '_inbox';
		if (inboxPath === '/') inboxPath = ''; // Root is an empty string in Obsidian API
		
		const inboxFolder = this.app.vault.getAbstractFileByPath(inboxPath || '/');
		
		if (!inboxFolder || !('children' in inboxFolder)) {
			new Notice(`Clara: Folder ${inboxPath || 'root'} not found.`);
			return;
		}

		// @ts-ignore
		const files = inboxFolder.children.filter((f: TAbstractFile) => f instanceof TFile && f.extension === 'md');
		
		if (files.length === 0) {
			new Notice('🎉 Inbox Zero Achieved!');
			return;
		}

		const currentFile = files[0] as TFile;
		
		// Open the file
		this.app.workspace.getLeaf(false).openFile(currentFile);

		// Open Triage Modal
		new SweepModal(this.app, this, currentFile, () => {
			// Callback after move, sweep next
			setTimeout(() => {
				this.startSweepMode();
			}, 300); // slight delay for smooth transition
		}).open();
	}
}
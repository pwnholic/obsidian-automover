import { App, FuzzySuggestModal, Notice, TFile, Modal, Setting } from 'obsidian';
import ClaraPlugin from './main';

interface TriageOption {
	label: string;
	action: string; // 'projects', '_incubator', 'resources', '_references', 'areas'
	requiresSubfolder: boolean;
}

export class SweepModal extends FuzzySuggestModal<TriageOption> {
	plugin: ClaraPlugin;
	file: TFile;
	onComplete: () => void;

	options: TriageOption[] = [
		{ label: '🚀 Promote to Project', action: 'projects', requiresSubfolder: false },
		{ label: '🥚 Send to Incubator', action: '_incubator', requiresSubfolder: false },
		{ label: '🧠 Save as Resource', action: 'resources', requiresSubfolder: true },
		{ label: '📚 Save as Reference', action: '_references', requiresSubfolder: true },
		{ label: '💼 Assign to Area', action: 'areas', requiresSubfolder: true }
	];

	constructor(app: App, plugin: ClaraPlugin, file: TFile, onComplete: () => void) {
		super(app);
		this.plugin = plugin;
		this.file = file;
		this.onComplete = onComplete;
		this.setPlaceholder(`Triage: ${file.basename}`);
	}

	getItems(): TriageOption[] {
		return this.options;
	}

	getItemText(item: TriageOption): string {
		return item.label;
	}

	onChooseItem(item: TriageOption, evt: MouseEvent | KeyboardEvent): void {
		if (item.requiresSubfolder) {
			new SubfolderPromptModal(this.app, item.action, async (subfolder) => {
				const dest = `${item.action}/${subfolder}`.replace(/\/+$/, '');
				await this.plugin.executeMove(this.file, dest);
				this.onComplete();
			}).open();
		} else {
			this.plugin.executeMove(this.file, item.action).then(() => {
				this.onComplete();
			});
		}
	}
}

class SubfolderPromptModal extends Modal {
	baseFolder: string;
	onSubmit: (result: string) => void;
	result: string = '';

	constructor(app: App, baseFolder: string, onSubmit: (result: string) => void) {
		super(app);
		this.baseFolder = baseFolder;
		this.onSubmit = onSubmit;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl('h2', { text: `Subfolder for ${this.baseFolder}/` });

		const inputSetting = new Setting(contentEl)
			.setName('Path')
			.addText((text) => {
				text.onChange((value) => {
					this.result = value;
				});
				text.inputEl.addEventListener('keydown', (e) => {
					if (e.key === 'Enter') {
						e.preventDefault();
						this.close();
						this.onSubmit(this.result);
					}
				});
			});
			
		// Focus the input
		setTimeout(() => inputSetting.controlEl.querySelector('input')?.focus(), 10);

		new Setting(contentEl)
			.addButton((btn) =>
				btn.setButtonText('Submit').setCta().onClick(() => {
					this.close();
					this.onSubmit(this.result);
				})
			);
	}

	onClose() {
		this.contentEl.empty();
	}
}
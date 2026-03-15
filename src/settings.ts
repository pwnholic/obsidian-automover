import { App, PluginSettingTab, Setting } from 'obsidian';
import ClaraPlugin from './main';

export interface Rule {
	condition: string;
	destination: string;
}

export interface ClaraSettings {
	inboxFolder: string;
	enableAutoRouting: boolean;
	rules: Rule[];
}

export const DEFAULT_SETTINGS: ClaraSettings = {
	inboxFolder: '/',
	enableAutoRouting: true,
	rules: [
		{ condition: 'fm.type === "project"', destination: 'projects' },
		{ condition: 'fm.type === "concept"', destination: 'resources' }
	]
}

export class ClaraSettingTab extends PluginSettingTab {
	plugin: ClaraPlugin;

	constructor(app: App, plugin: ClaraPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;
		containerEl.empty();
		containerEl.createEl('h2', {text: 'Clara Settings'});

		new Setting(containerEl)
			.setName('Inbox Folder')
			.setDesc('Folder to sweep')
			.addText(text => text
				.setPlaceholder('_inbox')
				.setValue(this.plugin.settings.inboxFolder)
				.onChange(async (value) => {
					this.plugin.settings.inboxFolder = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Enable Auto-Routing')
			.setDesc('Automatically move files when frontmatter changes match rules.')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.enableAutoRouting)
				.onChange(async (value) => {
					this.plugin.settings.enableAutoRouting = value;
					await this.plugin.saveSettings();
				}));

		containerEl.createEl('h3', {text: 'Logic Rules'});
		
		this.plugin.settings.rules.forEach((rule, index) => {
			const ruleDiv = containerEl.createDiv('rule-container');
			ruleDiv.style.display = 'flex';
			ruleDiv.style.gap = '10px';
			ruleDiv.style.marginBottom = '10px';

			const condInput = ruleDiv.createEl('input', { type: 'text', value: rule.condition });
			condInput.style.flex = '2';
			condInput.placeholder = 'Condition (e.g., fm.type === "project")';
			condInput.onchange = async () => {
				this.plugin.settings.rules[index].condition = condInput.value;
				await this.plugin.saveSettings();
			};

			const destInput = ruleDiv.createEl('input', { type: 'text', value: rule.destination });
			destInput.style.flex = '1';
			destInput.placeholder = 'Destination Folder';
			destInput.onchange = async () => {
				this.plugin.settings.rules[index].destination = destInput.value;
				await this.plugin.saveSettings();
			};

			const deleteBtn = ruleDiv.createEl('button', { text: 'X' });
			deleteBtn.onclick = async () => {
				this.plugin.settings.rules.splice(index, 1);
				await this.plugin.saveSettings();
				this.display();
			};
		});

		new Setting(containerEl)
			.addButton(btn => btn
				.setButtonText('+ Add Rule')
				.onClick(async () => {
					this.plugin.settings.rules.push({ condition: '', destination: '' });
					await this.plugin.saveSettings();
					this.display();
				}));
	}
}
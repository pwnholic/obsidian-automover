import { TFile, CachedMetadata, getAllTags } from 'obsidian';

/**
 * Safely evaluate a logic rule against a file's metadata.
 */
export function evaluateRule(condition: string, file: TFile, cache: CachedMetadata): boolean {
	if (!condition || condition.trim() === '') return false;

	const fm = cache.frontmatter || {};
	const originalTags = getAllTags(cache) || [];
	
	// Obsidian's getAllTags returns tags with '#'.
	// We also want to include tags written in frontmatter arrays that might not have '#'
	// Let's manually parse frontmatter tags if they exist just to be absolutely sure.
	let fmTags: string[] = [];
	if (fm.tags) {
		if (Array.isArray(fm.tags)) fmTags = fm.tags;
		else if (typeof fm.tags === 'string') fmTags = fm.tags.split(',').map(t => t.trim());
	}
	
	const allTagsSet = new Set([...originalTags, ...fmTags]);
	const allTagsArray = Array.from(allTagsSet);

	// Allow searching for both "#golang" and "golang"
	const tags = [...allTagsArray, ...allTagsArray.map(t => t.replace(/^#/, ''))];

	// Create context variables
	const context = {
		file: {
			name: file.basename,
			path: file.path,
			ctime: file.stat.ctime,
			mtime: file.stat.mtime,
			size: file.stat.size
		},
		fm: fm,
		frontmatter: fm,
		tags: tags,
		// Helper functions
		contains: (arrOrStr: any, val: string) => arrOrStr && arrOrStr.includes ? arrOrStr.includes(val) : false,
		startsWith: (str: string, val: string) => str && str.startsWith ? str.startsWith(val) : false,
		endsWith: (str: string, val: string) => str && str.endsWith ? str.endsWith(val) : false,
		regex: (str: string, pattern: RegExp) => str && pattern.test ? pattern.test(str) : false,
		date: (val: any) => new Date(val).getTime()
	};

	try {
		const keys = Object.keys(context);
		const values = Object.values(context);
		const evaluator = new Function(...keys, `return (${condition});`);
		return evaluator(...values) === true;
	} catch (e) {
		console.error(`Clara Logic Engine Error on "${condition}":`, e);
		return false;
	}
}
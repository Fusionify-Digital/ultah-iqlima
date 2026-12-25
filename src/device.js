// Phones and laptops with about 4 GB of memory or less get a lighter version of every scene.
// Browsers that do not report memory (Safari, Firefox) keep the full version.
export const LITE = typeof navigator !== 'undefined' && navigator.deviceMemory <= 4

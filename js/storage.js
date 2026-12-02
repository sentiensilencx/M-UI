/**
 * Central localStorage access for M-UI.
 * All keys live here so nothing else invents its own string.
 */

export const KEYS = {
  settings: 'm-ui-settings',
  chats: 'm-ui-chats',
  projects: 'm-ui-projects',
  artifacts: 'm-ui-artifacts',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('[m-ui storage] write failed', key, e);
  }
}

export function loadSettings() {
  return read(KEYS.settings, {});
}

export function saveSettings(obj) {
  write(KEYS.settings, obj || {});
}

export function clearSettings() {
  localStorage.removeItem(KEYS.settings);
}

export function loadChats() {
  return read(KEYS.chats, []);
}

export function saveChats(list) {
  write(KEYS.chats, Array.isArray(list) ? list : []);
}

export function clearChats() {
  localStorage.removeItem(KEYS.chats);
}

export function loadProjects() {
  return read(KEYS.projects, []);
}

export function saveProjects(list) {
  write(KEYS.projects, Array.isArray(list) ? list : []);
}

export function loadArtifacts() {
  return read(KEYS.artifacts, []);
}

export function saveArtifacts(list) {
  write(KEYS.artifacts, Array.isArray(list) ? list : []);
}

export function clearAll() {
  clearSettings();
  clearChats();
  localStorage.removeItem(KEYS.projects);
  localStorage.removeItem(KEYS.artifacts);
}

import { EMPTY_STATE, type State } from './woodpecker';

export async function loadState(): Promise<State> {
  const { state } = await chrome.storage.local.get<{ state?: State }>('state');
  return state ?? EMPTY_STATE;
}

export async function updateState(change: (state: State) => State): Promise<void> {
  await chrome.storage.local.set({ state: change(await loadState()) });
}

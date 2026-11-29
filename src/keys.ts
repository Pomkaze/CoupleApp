import AsyncStorage from '@react-native-async-storage/async-storage';
import { fromB64, toB64 } from './crypto';

// Les clés des groupes sont rangées uniquement sur cet appareil.
const keyName = (groupId: string) => `groupkey:${groupId}`;

export async function saveGroupKey(groupId: string, key: Uint8Array) {
  await AsyncStorage.setItem(keyName(groupId), toB64(key));
}

export async function loadGroupKey(groupId: string): Promise<Uint8Array | null> {
  const v = await AsyncStorage.getItem(keyName(groupId));
  return v ? fromB64(v) : null;
}

export async function forgetGroupKey(groupId: string) {
  await AsyncStorage.removeItem(keyName(groupId));
}

export async function getActiveGroupId() {
  return AsyncStorage.getItem('activeGroup');
}

export async function setActiveGroupId(id: string | null) {
  if (id) await AsyncStorage.setItem('activeGroup', id);
  else await AsyncStorage.removeItem('activeGroup');
}

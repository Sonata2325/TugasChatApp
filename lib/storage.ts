import AsyncStorage from '@react-native-async-storage/async-storage';

export type ChatMessage = {
  id: string;
  userId: string;
  text?: string;
  type: 'text' | 'image';
  createdAt: number;
  pending?: boolean;
  imageId?: string;
};

const CHAT_KEY = 'chat_messages_v1';
const IMAGE_KEY_PREFIX = 'image_msg_';

export async function loadMessages(): Promise<ChatMessage[]> {
  const raw = await AsyncStorage.getItem(CHAT_KEY);
  return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
}

export async function saveMessages(messages: ChatMessage[]) {
  await AsyncStorage.setItem(CHAT_KEY, JSON.stringify(messages));
}

export async function saveImageBase64(id: string, base64: string) {
  await AsyncStorage.setItem(IMAGE_KEY_PREFIX + id, base64);
}

export async function loadImageBase64(id: string): Promise<string | null> {
  return AsyncStorage.getItem(IMAGE_KEY_PREFIX + id);
}


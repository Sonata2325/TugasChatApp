import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { auth, db } from '@/lib/firebase';
import { ChatMessage, loadImageBase64, loadMessages, saveImageBase64, saveMessages } from '@/lib/storage';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { signOut } from 'firebase/auth';
import { collection, doc, onSnapshot, onSnapshot as onSnapshotUsers, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, FlatList, Image, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const ROOM_ID = 'kelas';
const COMPOSER_HEIGHT = 60;
const palette = ['#BBDEFB', '#C8E6C9', '#FFF59D', '#FFCCBC', '#E1BEE7', '#B2EBF2'];
const colorForUid = (uid: string) => palette[(uid.split('').reduce((s, c) => s + c.charCodeAt(0), 0)) % palette.length];

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const userId = auth.currentUser?.uid ?? 'anon';
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const insets = useSafeAreaInsets();
  const [kbVisible, setKbVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    let mounted = true;
    loadMessages().then((local) => {
      if (mounted) setMessages(local);
    });

    const q = query(
      collection(db, 'rooms', ROOM_ID, 'messages'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const remote: ChatMessage[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            userId: data.userId,
            text: data.text,
            type: (data.type ?? 'text') as 'text' | 'image',
            createdAt: (data.createdAt?.toMillis?.() ?? Date.now()) as number,
            imageId: data.imageId,
          };
        });
        setMessages((prev) => {
          const merged = mergeMessages(prev, remote);
          saveMessages(merged);
          return merged;
        });
      },
      (err) => {
        console.warn('Snapshot error', err);
      }
    );

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const unsubUsers = onSnapshotUsers(collection(db, 'users'), (snap) => {
      const map: Record<string, string> = {};
      snap.forEach((d) => {
        const data = d.data() as any;
        if (data.uid && data.username) map[data.uid] = data.username;
      });
      setUserNames(map);
    });
    return () => unsubUsers();
  }, []);

  useEffect(() => {
    const sh = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbVisible(true);
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hd = Keyboard.addListener('keyboardDidHide', () => {
      setKbVisible(false);
      setKeyboardHeight(0);
    });
    return () => {
      sh.remove();
      hd.remove();
    };
  }, []);

  const sorted = useMemo(() => [...messages].sort((a, b) => a.createdAt - b.createdAt), [messages]);

  const sendText = async () => {
    if (!text.trim()) return;
    const msg: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
      userId,
      text: text.trim(),
      type: 'text',
      createdAt: Date.now(),
    };
    setText('');
    Keyboard.dismiss();
    setMessages((prev) => {
      const next = [msg, ...prev];
      saveMessages(next);
      return next;
    });
    try {
      const ref = doc(collection(db, 'rooms', ROOM_ID, 'messages'), msg.id);
      await setDoc(ref, {
        userId,
        text: msg.text,
        type: 'text',
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('Send text failed, offline?', e);
    }
  };

  const sendImage = async () => {
    try {
      const pick = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
      if (pick.canceled || !pick.assets?.length) return;
      const asset = pick.assets[0];
      const manip = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.6, base64: true }
      );
      const id = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const msg: ChatMessage = {
        id,
        userId,
        type: 'image',
        imageId: id,
        createdAt: Date.now(),
      };
      if (manip.base64) await saveImageBase64(id, manip.base64);
      setMessages((prev) => {
        const next = [msg, ...prev];
        saveMessages(next);
        return next;
      });
      try {
        const ref = doc(collection(db, 'rooms', ROOM_ID, 'messages'), id);
        await setDoc(ref, {
          userId,
          type: 'image',
          imageId: id,
          hasImage: true,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.warn('Send image metadata failed, offline?', e);
      }
    } catch (e: any) {
      Alert.alert('Gagal pilih gambar', e.message ?? 'Terjadi kesalahan');
    }
  };

  const onLogout = async () => {
    await signOut(auth);
    router.replace('/login');
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <Pressable style={{ flex: 1 }} onPress={Keyboard.dismiss}>
        <ThemedView style={styles.container}>
          <View style={styles.header}>
            <ThemedText type="title">Ruang Kelas</ThemedText>
            <Button color="#ff6f61" title="Logout" onPress={onLogout} />
          </View>
          <FlatList
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            data={sorted}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageItem item={item} username={userNames[item.userId]} isMe={item.userId === userId} />
            )}
            contentContainerStyle={[
              styles.list,
              {
                paddingBottom:
                  COMPOSER_HEIGHT + (kbVisible ? Math.max(0, keyboardHeight - insets.bottom) : insets.bottom),
              },
            ]}
          />
          <View
            style={[
              styles.composerWrapper,
              { bottom: kbVisible ? Math.max(0, keyboardHeight - insets.bottom) : 0, height: COMPOSER_HEIGHT },
            ]}
          >
            <View style={styles.composer}>
              <TextInput
                placeholder="Tulis pesan…"
                value={text}
                onChangeText={setText}
                style={styles.input}
              />
              <Button color="#4CAF50" title="Kirim" onPress={sendText} />
              <Button color="#2196F3" title="Gambar" onPress={sendImage} />
            </View>
          </View>
        </ThemedView>
      </Pressable>
    </SafeAreaView>
  );
}

function MessageItem({ item, username, isMe }: { item: ChatMessage; username?: string; isMe: boolean }) {
  const [img, setImg] = useState<string | null>(null);
  useEffect(() => {
    if (item.type === 'image' && item.imageId) {
      loadImageBase64(item.imageId).then(setImg);
    }
  }, [item]);
  return (
    <View
      style={[
        styles.message,
        isMe ? styles.messageMe : styles.messageOther,
        { backgroundColor: colorForUid(item.userId) },
      ]}
    >
      <ThemedText type="defaultSemiBold" style={styles.sender}>{username ?? 'Pengguna'}</ThemedText>
      {item.type === 'text' ? (
        <ThemedText>{item.text}</ThemedText>
      ) : img ? (
        <Image
          source={{ uri: `data:image/jpeg;base64,${img}` }}
          style={{ width: 220, height: 220, borderRadius: 12 }}
        />
      ) : (
        <ThemedText>Gambar tersimpan lokal</ThemedText>
      )}
    </View>
  );
}

function mergeMessages(local: ChatMessage[], remote: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>();
  for (const m of [...local, ...remote]) {
    map.set(m.id, m);
  }
  return Array.from(map.values());
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: '#F9FAFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  composerWrapper: { position: 'absolute', left: 0, right: 0, paddingTop: 6, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderColor: '#eee' },
  composer: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 4 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#E3F2FD',
  },
  list: { gap: 10, paddingBottom: 8 },
  message: { maxWidth: '80%', padding: 10, borderRadius: 12, gap: 6, marginVertical: 4 },
  messageMe: { alignSelf: 'flex-end' },
  messageOther: { alignSelf: 'flex-start' },
  sender: { color: '#424242' },
});


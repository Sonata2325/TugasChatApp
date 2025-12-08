import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { auth, db } from '@/lib/firebase';
import { Link, router } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, Button, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

async function resolveEmail(identifier: string): Promise<string | null> {
  const id = identifier.trim();
  if (!id) return null;
  if (id.includes('@')) return id; // treat as email
  const q = query(collection(db, 'users'), where('username', '==', id));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const data = snap.docs[0].data() as { email?: string };
  return data.email ?? null;
}

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    try {
      setLoading(true);
      const email = await resolveEmail(identifier);
      if (!email) throw new Error('Username tidak ditemukan');
      await signInWithEmailAndPassword(auth, email, password);
      router.replace('/chat');
    } catch (e: any) {
      Alert.alert('Gagal Login', e.message ?? 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top','bottom']}>
      <ThemedView style={styles.container}>
      <ThemedText type="title">Masuk</ThemedText>
      <View style={styles.form}>
        <TextInput
          placeholder="Username atau Email"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
        />
        <Button color="#2196F3" title={loading ? 'Memproses…' : 'Login'} onPress={onLogin} disabled={loading} />
      </View>
      <Link href="/register" style={styles.link}>
        <ThemedText type="link">Belum punya akun? Daftar</ThemedText>
      </Link>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 12,
  },
  form: {
    gap: 12,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#E3F2FD',
  },
  link: {
    marginTop: 12,
  },
});


import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View, Button } from 'react-native';
import { Link, router } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, setDoc } from 'firebase/firestore';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '@/lib/firebase';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onRegister = async () => {
    try {
      setLoading(true);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const userRef = doc(collection(db, 'users'));
      await setDoc(userRef, {
        uid: cred.user.uid,
        username: username.trim(),
        email: email.trim(),
        createdAt: Date.now(),
      });
      router.replace('/chat');
    } catch (e: any) {
      Alert.alert('Gagal Daftar', e.message ?? 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top','bottom']}>
      <ThemedView style={styles.container}>
      <ThemedText type="title">Daftar</ThemedText>
      <View style={styles.form}>
        <TextInput
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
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
        <Button color="#4CAF50" title={loading ? 'Memproses…' : 'Daftar'} onPress={onRegister} disabled={loading} />
      </View>
      <Link href="/login" style={styles.link}>
        <ThemedText type="link">Sudah punya akun? Login</ThemedText>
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
    borderColor: '#A5D6A7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#E8F5E9',
  },
  link: {
    marginTop: 12,
  },
});

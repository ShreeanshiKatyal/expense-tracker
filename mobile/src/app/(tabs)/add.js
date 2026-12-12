import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform } from 'react-native';

import { api } from '../../api';
import ExpenseForm, { ScanBillCard } from '../../components/ExpenseForm';
import { Banner, Screen, T } from '../../components/ui';
import { useCategories } from '../../hooks';

export default function AddExpense() {
  const { categories } = useCategories();
  const [formKey, setFormKey] = useState(0); // changing this resets the form
  const [draft, setDraft] = useState({});
  const [scanning, setScanning] = useState(false);
  const [notice, setNotice] = useState(null); // { message, tone }

  async function save(data) {
    await api('/expenses', { method: 'POST', body: data });
    setDraft({}); setNotice(null); setFormKey((k) => k + 1);
    router.navigate('/home');
  }

  async function pick(source) {
    try {
      let result;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setNotice({ tone: 'danger', message: 'Camera permission is needed to scan a bill. Allow it in Settings, or choose a photo instead.' });
        result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      }
      if (result.canceled || !result.assets?.length) return;
      await scan(result.assets[0]);
    } catch (e) {
      setNotice({ tone: 'danger', message: e.message || 'Something went wrong with the photo.' });
    }
  }

  async function scan(asset) {
    setScanning(true); setNotice(null);
    try {
      const form = new FormData();
      if (Platform.OS === 'web') {
        form.append('file', await (await fetch(asset.uri)).blob(), 'bill.jpg');
      } else {
        form.append('file', { uri: asset.uri, name: 'bill.jpg', type: asset.mimeType || 'image/jpeg' });
      }
      const r = await api('/receipts/scan', { method: 'POST', formData: form });
      setDraft({
        amount: r.amount ?? undefined,
        category_id: r.category_id ?? null,
        description: r.description || undefined,
        merchant: r.merchant || undefined,
        expense_date: r.expense_date || undefined,
      });
      setFormKey((k) => k + 1);
      setNotice(
        r.amount && r.amount_confident
          ? { tone: 'success', message: 'Bill read! Check the details below, then save.' }
          : { tone: 'warning', message: r.amount ? 'We read the bill, but please double-check the amount.' : "We couldn't find the total. Please type the amount." },
      );
    } catch (e) {
      setNotice({ tone: 'danger', message: e.message });
    } finally {
      setScanning(false);
    }
  }

  function onScanPress() {
    if (Platform.OS === 'web') return pick('library');
    Alert.alert('Scan a bill', 'How do you want to add it?', [
      { text: 'Take a photo', onPress: () => pick('camera') },
      { text: 'Choose from gallery', onPress: () => pick('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <Screen>
      <T v="h1">Add expense</T>
      <ScanBillCard onPress={onScanPress} loading={scanning} />
      {notice && <Banner message={notice.message} tone={notice.tone} />}
      <ExpenseForm key={formKey} categories={categories} initial={draft} onSubmit={save} />
    </Screen>
  );
}

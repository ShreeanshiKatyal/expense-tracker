import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api } from '../../api';
import ExpenseForm from '../../components/ExpenseForm';
import { ErrorBanner, Loading, RoundButton, Screen, T } from '../../components/ui';
import { useCategories } from '../../hooks';
import { confirmAsync } from '../../utils';

export default function EditExpense() {
  const { id } = useLocalSearchParams();
  const { categories } = useCategories();
  const [expense, setExpense] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/expenses/${id}`).then(setExpense).catch((e) => setError(e.message));
  }, [id]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/expenses'));

  async function save(data) {
    await api(`/expenses/${id}`, { method: 'PUT', body: data });
    goBack();
  }

  async function remove() {
    if (!(await confirmAsync('Delete this expense?', "This can't be undone.", 'Delete'))) return;
    try {
      await api(`/expenses/${id}`, { method: 'DELETE' });
      goBack();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!expense && !error) return <Loading />;

  return (
    <Screen>
      <View style={styles.header}>
        <RoundButton icon="chevron-back" onPress={goBack} />
        <T v="h2">Edit expense</T>
      </View>
      <ErrorBanner message={error} />
      {expense && (
        <ExpenseForm categories={categories} initial={expense} onSubmit={save} submitLabel="Save changes" onDelete={remove} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

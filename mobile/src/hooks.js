import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api } from './api';

/** Default + custom categories, refreshed every time the screen is opened. */
export function useCategories() {
  const [categories, setCategories] = useState([]);
  const reload = useCallback(async () => {
    try { setCategories(await api('/categories')); } catch { /* shown elsewhere */ }
  }, []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { categories, reload };
}

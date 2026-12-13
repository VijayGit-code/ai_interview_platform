import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type Theme = 'dark' | 'light';
const stored = (() => { try { return localStorage.getItem('theme') as Theme | null; } catch { return null; } })();
const initialTheme: Theme = stored ?? 'dark';

const apply = (t: Theme) => {
  document.documentElement.classList.toggle('dark', t === 'dark');
  try { localStorage.setItem('theme', t); } catch { /* ignore */ }
};
apply(initialTheme);

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: initialTheme, sidebarOpen: false },
  reducers: {
    setTheme(s, a: PayloadAction<Theme>) { s.theme = a.payload; apply(a.payload); },
    toggleTheme(s) { s.theme = s.theme === 'dark' ? 'light' : 'dark'; apply(s.theme); },
    setSidebar(s, a: PayloadAction<boolean>) { s.sidebarOpen = a.payload; },
  },
});

export const { setTheme, toggleTheme, setSidebar } = uiSlice.actions;
export default uiSlice.reducer;

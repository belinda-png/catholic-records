import React from 'react';
import { AppShell } from './components/AppShell';
import { FinanceProvider } from './contexts/FinanceContext';
import { RecordsProvider } from './contexts/RecordsContext';
import { UIProvider } from './contexts/UIContext';

export function App() {
  return (
    <RecordsProvider>
      <FinanceProvider>
        <UIProvider>
          <AppShell />
        </UIProvider>
      </FinanceProvider>
    </RecordsProvider>
  );
}

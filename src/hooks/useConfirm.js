import { useState, useCallback } from 'react';

/**
 * アプリ内確認ダイアログの状態管理を担うカスタムフック
 */
export const useConfirm = () => {
  const [confirmDialog, setConfirmDialog] = useState(null);

  const openConfirm = useCallback((options) => {
    setConfirmDialog(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  return {
    confirmDialog,
    openConfirm,
    closeConfirm,
  };
};

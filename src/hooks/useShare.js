import { useState, useEffect, useCallback } from 'react';
import { encodeShareData, decodeShareData } from '../utils/shareUtils';
import { safeReadStorage, validateCartItems } from '../utils/storageUtils';
import { STORAGE_KEYS } from './useEstimatorState';

/**
 * URLパラメータ (?s=...) によるカート・比較表の共有と復元を担うカスタムフック
 */
export const useShare = ({
  replaceCartFromShare,
  replaceCompareFromShare,
  onSwitchTab,
  onNotify,
}) => {
  const [pendingShareData, setPendingShareData] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('s');
    if (!encoded) return;

    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, '', cleanUrl);

    decodeShareData(encoded)
      .then((decoded) => {
        if (!decoded || decoded.items.length === 0) return;

        const targetKey =
          decoded.target === 'compare' ? STORAGE_KEYS.compare : STORAGE_KEYS.items;
        const existingItems = safeReadStorage(targetKey, validateCartItems, []);
        const label = decoded.target === 'compare' ? '比較表' : '見積もりリスト';

        if (existingItems.length === 0) {
          if (decoded.target === 'compare') {
            replaceCompareFromShare(decoded.items);
            onSwitchTab?.('compare');
          } else {
            replaceCartFromShare(decoded.items, decoded.budget);
            onSwitchTab?.('cart');
          }
          onNotify?.(`共有された${label}（${decoded.items.length}点）を読み込みました。`, 'success');
        } else {
          setPendingShareData(decoded);
        }
      })
      .catch((err) => {
        console.error('Failed to decode shared cart:', err);
        onNotify?.('共有URLの読み込みに失敗しました', 'error');
      });
  }, [replaceCartFromShare, replaceCompareFromShare, onSwitchTab, onNotify]);

  const acceptPendingShare = useCallback(() => {
    if (!pendingShareData) return;
    const isCompare = pendingShareData.target === 'compare';
    const label = isCompare ? '比較表' : '見積もりリスト';

    if (isCompare) {
      replaceCompareFromShare(pendingShareData.items);
      onSwitchTab?.('compare');
    } else {
      replaceCartFromShare(pendingShareData.items, pendingShareData.budget);
      onSwitchTab?.('cart');
    }
    onNotify?.(`共有された${label}（${pendingShareData.items.length}点）を読み込みました。`, 'success');
    setPendingShareData(null);
  }, [pendingShareData, replaceCartFromShare, replaceCompareFromShare, onSwitchTab, onNotify]);

  const dismissPendingShare = useCallback(() => {
    setPendingShareData(null);
  }, []);

  const sharePayload = useCallback(
    async (itemsToShare, budgetToShare, target = 'cart') => {
      try {
        const encoded = await encodeShareData({
          items: itemsToShare,
          budget: budgetToShare,
          target,
        });
        const shareUrl = `${window.location.origin}${window.location.pathname}?s=${encoded}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          onNotify?.('共有URLをクリップボードにコピーしました', 'success');
          return true;
        }
        window.prompt('以下のURLをコピーして共有してください', shareUrl);
        return true;
      } catch (err) {
        console.error('Failed to share cart:', err);
        onNotify?.('共有URLの作成に失敗しました', 'error');
        return false;
      }
    },
    [onNotify]
  );

  return {
    pendingShareData,
    acceptPendingShare,
    dismissPendingShare,
    sharePayload,
  };
};

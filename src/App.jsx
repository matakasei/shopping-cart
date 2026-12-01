import { useState, useCallback, useRef } from 'react';
import './App.css';
import AddItemForm from './components/AddItemForm';
import CartList from './components/CartList';
import SavedCartsList from './components/SavedCartsList';
import CompareList from './components/CompareList';
import ToastContainer from './components/ToastContainer';
import ConfirmDialog from './components/ConfirmDialog';
import { ShoppingCart, Archive, SplitSquareHorizontal, Share2, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useEstimatorState } from './hooks/useEstimatorState';
import { useConfirm } from './hooks/useConfirm';
import { useShare } from './hooks/useShare';

function App() {
  const [activeTab, setActiveTab] = useState('cart');
  const [toasts, setToasts] = useState([]);
  const tabRefs = useRef({});

  const TAB_ORDER = ['cart', 'compare', 'saved'];

  const handleTabKeyDown = (e, currentTab) => {
    const idx = TAB_ORDER.indexOf(currentTab);
    if (idx === -1) return;

    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TAB_ORDER.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TAB_ORDER[nextIdx];
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', action = null) => {
    const id = uuidv4();
    setToasts((prev) => [
      ...prev,
      {
        id,
        message,
        type,
        actionLabel: action?.label,
        onAction: action?.onAction,
      },
    ]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, action ? 5000 : 3200);
  }, []);

  const {
    cartItems,
    compareItems,
    savedCarts,
    budget,
    setBudget,
    addCartItem,
    updateCartItem,
    removeCartItem,
    restoreCartItemAt,
    clearCart,
    loadSampleCart,
    addCompareItem,
    removeCompareItem,
    restoreCompareItemAt,
    clearCompare,
    loadSampleCompare,
    saveCurrentCart,
    removeSavedCart,
    restoreSavedCart,
    replaceCartFromShare,
    replaceCompareFromShare,
  } = useEstimatorState(showToast);

  const { confirmDialog, openConfirm, closeConfirm } = useConfirm();

  const { pendingShareData, acceptPendingShare, dismissPendingShare, sharePayload } = useShare({
    replaceCartFromShare,
    replaceCompareFromShare,
    onSwitchTab: setActiveTab,
    onNotify: showToast,
  });

  const [mobileFormOpen, setMobileFormOpen] = useState(() => cartItems.length === 0);

  const handleAddToCart = (item) => {
    if (!addCartItem(item)) return;
    setActiveTab('cart');
    showToast(`「${item.title}」をカートに追加しました`, 'success');
  };

  const handleAddToCompare = (item) => {
    if (!addCompareItem(item)) return;
    setActiveTab('compare');
    showToast(`「${item.title}」を比較表に追加しました`, 'success');
  };

  const handleCopyCartItemToCompare = (item) => {
    const copied = { ...item, id: uuidv4(), included: true, addedAt: Date.now() };
    if (!addCompareItem(copied)) return;
    showToast(`「${item.title}」を比較表にコピーしました`, 'info');
  };

  const handleSendCompareItemToCart = (item) => {
    const copied = { ...item, id: uuidv4(), included: true, addedAt: Date.now() };
    if (!addCartItem(copied)) return;
    showToast(`「${item.title}」をカートに追加しました`, 'success');
  };

  const handleRemoveFromCart = (id) => {
    const removed = removeCartItem(id);
    if (!removed) return;
    showToast(`「${removed.item.title}」を削除しました`, 'info', {
      label: '元に戻す',
      onAction: () => restoreCartItemAt(removed.item, removed.index),
    });
  };

  const handleRemoveFromCompare = (id) => {
    const removed = removeCompareItem(id);
    if (!removed) return;
    showToast(`「${removed.item.title}」を比較から削除しました`, 'info', {
      label: '元に戻す',
      onAction: () => restoreCompareItemAt(removed.item, removed.index),
    });
  };

  const handleClearCart = () => {
    openConfirm({
      title: 'カートをすべてクリア',
      message: '現在のカートの中身をすべて削除しますか？この操作は取り消せません。',
      confirmLabel: 'すべて削除',
      danger: true,
      onConfirm: () => {
        clearCart();
        closeConfirm();
        showToast('カートを空にしました', 'info');
      },
    });
  };

  const handleClearCompare = () => {
    openConfirm({
      title: '比較表をすべてクリア',
      message: '比較表の商品をすべて削除しますか？',
      confirmLabel: 'すべて削除',
      danger: true,
      onConfirm: () => {
        clearCompare();
        closeConfirm();
        showToast('比較表を空にしました', 'info');
      },
    });
  };

  const handleLoadSample = () => {
    loadSampleCart();
    setActiveTab('cart');
    showToast('サンプル商品を読み込みました', 'info');
  };

  const handleLoadCompareSample = () => {
    loadSampleCompare();
    setActiveTab('compare');
    showToast('比較サンプル商品を読み込みました', 'info');
  };

  const handleSaveCart = (name, items, total) => {
    saveCurrentCart(name, items, total);
    showToast(`「${name}」を保存しました`, 'success');
    setActiveTab('saved');
  };

  const handleRemoveSavedCart = (id) => {
    openConfirm({
      title: '保存済みカートを削除',
      message: 'この保存済みカートを削除してもよろしいですか？',
      confirmLabel: '削除する',
      danger: true,
      onConfirm: () => {
        removeSavedCart(id);
        closeConfirm();
        showToast('保存済みカートを削除しました', 'info');
      },
    });
  };

  const handleRestoreCart = (cart) => {
    if (cartItems.length > 0) {
      openConfirm({
        title: 'カートを上書き復元',
        message: `現在のカートの中身を消去し、「${cart.name}」の内容で上書きしますか？`,
        confirmLabel: '上書きして復元',
        danger: false,
        onConfirm: () => {
          restoreSavedCart(cart);
          closeConfirm();
          showToast(`「${cart.name}」をカートに復元しました`, 'success');
          setActiveTab('cart');
        },
      });
      return;
    }
    restoreSavedCart(cart);
    showToast(`「${cart.name}」をカートに復元しました`, 'success');
    setActiveTab('cart');
  };

  const pendingTargetLabel = pendingShareData?.target === 'compare' ? '比較表' : 'カート';

  return (
    <div className="app-container">
      <header className="header">
        <h1>Multi-Cart Estimator</h1>
        <p>複数のECサイトの商品をまとめて予算を見積もる</p>
      </header>

      {pendingShareData && (
        <div className="glass-panel share-banner fade-in">
          <div className="share-banner-text">
            <Share2 size={18} aria-hidden="true" />
            <span>
              URLに共有されたリスト（{pendingShareData.items.length}点）が含まれています。現在の{pendingTargetLabel}を上書きして読み込みますか？
            </span>
          </div>
          <div className="share-banner-actions">
            <button type="button" className="btn btn-primary" onClick={acceptPendingShare}>
              読み込む
            </button>
            <button type="button" className="btn" onClick={dismissPendingShare}>
              現在の{pendingTargetLabel}を維持
            </button>
          </div>
        </div>
      )}

      <main className="main-grid">
        <div className="sidebar">
          <button
            type="button"
            className="glass-panel mobile-add-toggle"
            aria-expanded={mobileFormOpen}
            onClick={() => setMobileFormOpen((prev) => !prev)}
          >
            <span className="mobile-add-toggle-label">
              <Plus size={18} aria-hidden="true" /> 商品を追加
            </span>
            {mobileFormOpen ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
          </button>

          <div className={`sidebar-form-wrapper ${mobileFormOpen ? 'is-open' : ''}`}>
            <AddItemForm
              onAdd={handleAddToCart}
              onAddToCompare={handleAddToCompare}
              defaultTarget={activeTab === 'compare' ? 'compare' : 'cart'}
              onNotify={showToast}
            />
          </div>
        </div>

        <div className="main-content">
          <div className="tabs" role="tablist" aria-label="表示切替">
            <button
              ref={(el) => { tabRefs.current.cart = el; }}
              id="tab-cart"
              type="button"
              role="tab"
              aria-selected={activeTab === 'cart'}
              aria-controls="panel-cart"
              tabIndex={activeTab === 'cart' ? 0 : -1}
              className={`btn tab-btn ${activeTab === 'cart' ? 'btn-primary active' : ''}`}
              onClick={() => setActiveTab('cart')}
              onKeyDown={(e) => handleTabKeyDown(e, 'cart')}
            >
              <ShoppingCart size={18} aria-hidden="true" /> 現在のカート ({cartItems.length})
            </button>
            <button
              ref={(el) => { tabRefs.current.compare = el; }}
              id="tab-compare"
              type="button"
              role="tab"
              aria-selected={activeTab === 'compare'}
              aria-controls="panel-compare"
              tabIndex={activeTab === 'compare' ? 0 : -1}
              className={`btn tab-btn ${activeTab === 'compare' ? 'btn-primary active' : ''}`}
              onClick={() => setActiveTab('compare')}
              onKeyDown={(e) => handleTabKeyDown(e, 'compare')}
            >
              <SplitSquareHorizontal size={18} aria-hidden="true" /> 比較表 ({compareItems.length})
            </button>
            <button
              ref={(el) => { tabRefs.current.saved = el; }}
              id="tab-saved"
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              aria-controls="panel-saved"
              tabIndex={activeTab === 'saved' ? 0 : -1}
              className={`btn tab-btn ${activeTab === 'saved' ? 'btn-primary active' : ''}`}
              onClick={() => setActiveTab('saved')}
              onKeyDown={(e) => handleTabKeyDown(e, 'saved')}
            >
              <Archive size={18} aria-hidden="true" /> 保存済みリスト ({savedCarts.length})
            </button>
          </div>

          <div id="panel-cart" role="tabpanel" aria-labelledby="tab-cart" hidden={activeTab !== 'cart'}>
            <div className="section-header-row">
              <h2 className="section-title">
                <ShoppingCart size={20} aria-hidden="true" /> カート一覧
              </h2>
              {cartItems.length > 0 && (
                <button type="button" className="btn btn-danger btn-clear-sm" onClick={handleClearCart}>
                  すべてクリア
                </button>
              )}
            </div>
            <CartList
              items={cartItems}
              budget={budget}
              onUpdateBudget={setBudget}
              onUpdateItem={updateCartItem}
              onRemove={handleRemoveFromCart}
              onAddToCompare={handleCopyCartItemToCompare}
              onSaveCart={handleSaveCart}
              onLoadSample={handleLoadSample}
              onShareCart={() => sharePayload(cartItems, budget, 'cart')}
              onNotify={showToast}
            />
          </div>

          <div id="panel-compare" role="tabpanel" aria-labelledby="tab-compare" hidden={activeTab !== 'compare'}>
            <CompareList
              items={compareItems}
              onRemove={handleRemoveFromCompare}
              onClear={handleClearCompare}
              onAddToCart={handleSendCompareItemToCart}
              onLoadSample={handleLoadCompareSample}
              onShareCompare={() => sharePayload(compareItems, null, 'compare')}
            />
          </div>

          <div id="panel-saved" role="tabpanel" aria-labelledby="tab-saved" hidden={activeTab !== 'saved'}>
            <SavedCartsList
              savedCarts={savedCarts}
              onRemoveCart={handleRemoveSavedCart}
              onRestoreCart={handleRestoreCart}
              onShareSavedCart={(cart) => sharePayload(cart.items, cart.budget ?? null, 'cart')}
            />
          </div>
        </div>
      </main>
      <ConfirmDialog dialog={confirmDialog} onCancel={closeConfirm} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;

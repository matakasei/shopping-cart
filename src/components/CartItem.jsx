import { useState } from 'react';
import { ExternalLink, Trash2, SplitSquareHorizontal, Minus, Plus, Edit2, Check, Truck, Coins } from 'lucide-react';
import { formatJPY, getItemBreakdown } from '../utils/cartUtils';
import { sanitizeHttpUrl } from '../utils/urlParser';
import { LIMITS } from '../utils/storageUtils';
import './CartItem.css';

const CartItem = ({ item, onUpdateItem, onRemove, onAddToCompare }) => {
  const { title, imageUrl, url, siteInfo } = item;
  const safeUrl = sanitizeHttpUrl(url);
  const safeImageUrl = sanitizeHttpUrl(imageUrl);
  const isIncluded = item.included !== false;
  const breakdown = getItemBreakdown(item);
  const { price, quantity, shipping, points, effectiveTotal } = breakdown;

  const [editingField, setEditingField] = useState(null); // 'title' | 'price' | 'shipping' | 'points' | null
  const [editValue, setEditValue] = useState('');
  const [pointsUnit, setPointsUnit] = useState('pt'); // 'pt' | 'percent'

  const startEditing = (field, currentVal) => {
    if (!onUpdateItem) return;
    setEditingField(field);
    if (field === 'points') {
      setPointsUnit('pt');
    }
    setEditValue(String(currentVal));
  };

  const commitEdit = () => {
    if (!editingField || !onUpdateItem) return;

    if (editingField === 'title') {
      const trimmed = editValue.trim().slice(0, LIMITS.MAX_TITLE_LENGTH);
      if (trimmed) {
        onUpdateItem(item.id, { title: trimmed });
      }
      setEditingField(null);
      return;
    }

    if (editingField === 'points' && pointsUnit === 'percent') {
      const rate = parseFloat(editValue);
      if (!Number.isNaN(rate) && rate >= 0) {
        const clampedRate = Math.min(100, rate);
        const computed = Math.min(
          LIMITS.MAX_PRICE,
          Math.round((price * quantity * clampedRate) / 100)
        );
        onUpdateItem(item.id, { points: computed });
      }
      setEditingField(null);
      return;
    }

    const numeric = parseInt(editValue, 10);
    if (!Number.isNaN(numeric) && numeric >= 0) {
      const clamped = Math.min(LIMITS.MAX_PRICE, numeric);
      onUpdateItem(item.id, { [editingField]: clamped });
    }
    setEditingField(null);
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      commitEdit();
    } else if (e.key === 'Escape') {
      setEditingField(null);
    }
  };

  const showEffectiveSubtotal = quantity > 1 || shipping > 0 || points > 0;

  return (
    <div className={`glass-panel cart-item ${!isIncluded ? 'is-paused' : ''}`}>
      {onUpdateItem && (
        <label
          className="cart-item-include-toggle"
          title={isIncluded ? '見積もりに含める（クリックで保留）' : '保留中（クリックで見積もりに戻す）'}
        >
          <input
            type="checkbox"
            checked={isIncluded}
            aria-label={`${title}を見積もりに含める`}
            onChange={() => onUpdateItem(item.id, { included: !isIncluded })}
          />
        </label>
      )}

      <div className="cart-item-image">
        {safeImageUrl ? (
          <img src={safeImageUrl} alt={title} />
        ) : (
          <div className="no-image">{siteInfo.logoText}</div>
        )}
      </div>

      <div className="cart-item-content">
        <div className="cart-item-header">
          <div className="cart-item-badges">
            <span className="site-badge" style={{ backgroundColor: siteInfo.color }}>
              {siteInfo.siteName}
            </span>
            {!isIncluded && <span className="paused-badge">保留中</span>}
          </div>
          {safeUrl && (
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="external-link">
              商品ページ <ExternalLink size={14} />
            </a>
          )}
        </div>

        {editingField === 'title' ? (
          <div className="title-edit-mode">
            <input
              type="text"
              className="title-input"
              value={editValue}
              maxLength={LIMITS.MAX_TITLE_LENGTH}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={handleEditKeyDown}
              onBlur={commitEdit}
              autoFocus
            />
            <button
              className="btn-icon small success"
              onMouseDown={(e) => e.preventDefault()}
              onClick={commitEdit}
              aria-label="商品名を確定"
            >
              <Check size={14} />
            </button>
          </div>
        ) : (
          <div className="cart-item-title-row">
            <h3 className="cart-item-title" title={title}>{title}</h3>
            {onUpdateItem && (
              <button
                className="btn-icon tiny edit-inline-btn"
                onClick={() => startEditing('title', title)}
                title="商品名を編集"
                aria-label="商品名を編集"
              >
                <Edit2 size={12} />
              </button>
            )}
          </div>
        )}

        <div className="cart-item-price-container">
          {editingField === 'price' ? (
            <div className="price-edit-mode">
              <span className="currency-symbol">¥</span>
              <input
                type="number"
                className="price-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleEditKeyDown}
                onBlur={commitEdit}
                autoFocus
                min="0"
                max={LIMITS.MAX_PRICE}
              />
              <button
                className="btn-icon small success"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitEdit}
                aria-label="価格を確定"
              >
                <Check size={14} />
              </button>
            </div>
          ) : (
            <div className="cart-item-price-row">
              <div className="cart-item-price">
                {formatJPY(price)}
                {onUpdateItem && (
                  <button
                    className="btn-icon tiny edit-inline-btn"
                    onClick={() => startEditing('price', price)}
                    title="本体価格を編集"
                    aria-label="本体価格を編集"
                  >
                    <Edit2 size={12} />
                  </button>
                )}
              </div>
              {showEffectiveSubtotal && (
                <div className="effective-subtotal">
                  実質小計: <strong>{formatJPY(effectiveTotal)}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="cart-item-modifiers">
          {editingField === 'shipping' ? (
            <div className="modifier-edit-chip">
              <Truck size={12} />
              <span>送料 ¥</span>
              <input
                type="number"
                className="modifier-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleEditKeyDown}
                onBlur={commitEdit}
                autoFocus
                min="0"
                max={LIMITS.MAX_PRICE}
              />
              <button
                className="btn-icon tiny success"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitEdit}
                aria-label="送料を確定"
              >
                <Check size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`modifier-chip ${shipping > 0 ? 'has-shipping' : ''}`}
              onClick={() => startEditing('shipping', shipping)}
              title="クリックして送料を編集"
            >
              <Truck size={12} />
              <span>{shipping > 0 ? `送料 +${formatJPY(shipping)}` : '送料無料'}</span>
            </button>
          )}

          {editingField === 'points' ? (
            <div className="modifier-edit-chip">
              <Coins size={12} />
              <button
                type="button"
                className="modifier-unit-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const next = pointsUnit === 'pt' ? 'percent' : 'pt';
                  setPointsUnit(next);
                  setEditValue('0');
                }}
                title="pt / % を切り替え"
              >
                {pointsUnit === 'pt' ? 'pt' : '%'}
              </button>
              <input
                type="number"
                className="modifier-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={handleEditKeyDown}
                onBlur={commitEdit}
                autoFocus
                min="0"
                max={pointsUnit === 'percent' ? 100 : LIMITS.MAX_PRICE}
                step={pointsUnit === 'percent' ? '0.5' : '1'}
              />
              <button
                className="btn-icon tiny success"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitEdit}
                aria-label="ポイントを確定"
              >
                <Check size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`modifier-chip ${points > 0 ? 'has-points' : ''}`}
              onClick={() => startEditing('points', points)}
              title="クリックしてポイント還元を編集"
            >
              <Coins size={12} />
              <span>{points > 0 ? `-${points.toLocaleString()}pt` : 'ポイント 0pt'}</span>
            </button>
          )}
        </div>

        <div className="cart-item-actions">
          <div className="quantity-control">
            <button
              className="btn-icon small"
              onClick={() => onUpdateItem(item.id, { quantity: Math.max(1, quantity - 1) })}
              disabled={quantity <= 1}
              aria-label="数量を減らす"
            >
              <Minus size={14} />
            </button>
            <span className="quantity">{quantity}</span>
            <button
              className="btn-icon small"
              onClick={() =>
                onUpdateItem(item.id, { quantity: Math.min(LIMITS.MAX_QUANTITY, quantity + 1) })
              }
              disabled={quantity >= LIMITS.MAX_QUANTITY}
              aria-label="数量を増やす"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="action-buttons">
            {onAddToCompare && (
              <button
                className="btn-icon"
                onClick={() => onAddToCompare(item)}
                title="比較表にコピー"
                aria-label="比較表にコピー"
              >
                <SplitSquareHorizontal size={18} />
              </button>
            )}
            <button
              className="btn-icon danger"
              onClick={() => onRemove(item.id)}
              title="削除"
              aria-label="商品を削除"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartItem;

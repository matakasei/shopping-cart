import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { encodeShareData } from '../utils/shareUtils';

describe('App integration flows', () => {
  it('adds an item with percentage points, toggles pause, and supports Undo on delete', async () => {
    const user = userEvent.setup();
    render(<App />);

    // URLなしで手動入力フォームを開く
    await user.click(screen.getByRole('button', { name: /URLなしで手動入力する/ }));

    await user.type(screen.getByLabelText(/商品名/), 'テストヘッドホン');
    await user.type(screen.getByLabelText(/本体価格/), '10000');

    // ポイントを % モードに切り替えて 10% (1000pt) を入力
    await user.click(screen.getByRole('button', { name: '%' }));
    const pointsInput = screen.getByLabelText('ポイント');
    await user.clear(pointsInput);
    await user.type(pointsInput, '10');

    await user.click(screen.getByRole('button', { name: 'カートに追加' }));

    // 実質合計が 9,000円 になっていることを確認
    const summaryPanel = screen.getByRole('heading', { name: /お見積り合計/ }).closest('.summary-panel');
    const summaryTotal = summaryPanel.querySelector('.summary-total');
    expect(summaryTotal).toHaveTextContent(/9,000/);

    // 保留チェックを外すと合計から除外 (¥0) される
    const pauseCheckbox = screen.getByRole('checkbox', { name: /テストヘッドホンを見積もりに含める/ });
    await user.click(pauseCheckbox);
    expect(summaryTotal).toHaveTextContent(/￥0|¥0/);

    // 再チェックで ¥9,000 に戻る
    await user.click(pauseCheckbox);
    expect(summaryTotal).toHaveTextContent(/9,000/);

    // 削除後、「元に戻す」ボタンで復元できる
    await user.click(screen.getByRole('button', { name: '商品を削除' }));
    expect(screen.getByText('カートは空です。')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '元に戻す' }));
    expect(screen.getByText('テストヘッドホン')).toBeInTheDocument();
  });

  it('prompts confirmation before overwriting existing cart from shared URL', async () => {
    const user = userEvent.setup();

    localStorage.setItem(
      'multi-cart-items',
      JSON.stringify([
        {
          id: 'existing-1',
          title: '既存の商品',
          price: 1000,
          quantity: 1,
          shipping: 0,
          points: 0,
          url: '',
          imageUrl: '',
          siteInfo: { siteName: '手動入力', color: 'var(--color-other)', logoText: 'MEMO', domain: '' },
          included: true,
        },
      ])
    );

    const encoded = await encodeShareData({
      budget: 20000,
      items: [
        {
          title: '共有されたキーボード',
          price: 15000,
          quantity: 1,
          shipping: 0,
          points: 500,
          url: 'https://www.amazon.co.jp/dp/B0SHARE',
          imageUrl: '',
        },
      ],
    });

    window.history.replaceState({}, '', `/?s=${encoded}`);
    render(<App />);

    // 上書き確認バナーが表示される
    const acceptBtn = await screen.findByRole('button', { name: '読み込む' });
    await user.click(acceptBtn);

    await waitFor(() => {
      expect(screen.getByText('共有されたキーボード')).toBeInTheDocument();
    });
    expect(screen.queryByText('既存の商品')).not.toBeInTheDocument();
  });
});

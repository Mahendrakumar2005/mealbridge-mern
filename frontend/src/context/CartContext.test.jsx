import { render, screen, fireEvent } from '@testing-library/react';
import { CartProvider, useCart } from './CartContext';

const Probe = () => {
  const { items, addItem, removeItem, updateQuantity } = useCart();
  return (
    <div>
      <div data-testid="count">{items.length}</div>
      <div data-testid="items">{items.map((i) => `${i.menuItemId}:${i.quantity}`).join(',')}</div>
      <button onClick={() => addItem({ menuItemId: '1', name: 'A', price: 5, quantity: 1 })}>add</button>
      <button onClick={() => updateQuantity('1', 3)}>update</button>
      <button onClick={() => removeItem('1')}>remove</button>
    </div>
  );
};

test('cart add, update quantity and remove', () => {
  render(<CartProvider><Probe /></CartProvider>);
  expect(screen.getByTestId('count')).toHaveTextContent('0');
  fireEvent.click(screen.getByText('add'));
  expect(screen.getByTestId('items')).toHaveTextContent('1:1');
  fireEvent.click(screen.getByText('add'));
  expect(screen.getByTestId('items')).toHaveTextContent('1:2');
  fireEvent.click(screen.getByText('update'));
  expect(screen.getByTestId('items')).toHaveTextContent('1:3');
  fireEvent.click(screen.getByText('remove'));
  expect(screen.getByTestId('count')).toHaveTextContent('0');
});

import { render, screen } from '@testing-library/react';
import Home from './Home';

test('renders hero', () => {
  render(<Home />);
  expect(screen.getByText('MealBridge')).toBeInTheDocument();
  expect(screen.getByText('Good Food. Fair Prices. Less Waste.')).toBeInTheDocument();
});

import { useEffect, useState } from 'react';
import api from '../api/axios';

const Surplus = () => {
  const [listings, setListings] = useState([]);
  useEffect(() => {
    api.get('/surplus').then((res) => setListings(res.data.data.listings));
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-6">Surplus Marketplace</h1>
      {listings.map((l) => (
        <div key={l._id} className="border rounded p-4 mb-4">
          <h3>{l.title}</h3>
          <p>${l.discountedPrice} (was $l.originalPrice)</p>
          <p>Available: {l.availableQuantity - l.reservedQuantity - l.collectedQuantity}</p>
        </div>
      ))}
    </div>
  );
};

export default Surplus;

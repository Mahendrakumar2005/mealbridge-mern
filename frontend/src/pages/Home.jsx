const Home = () => (
  <div className="max-w-7xl mx-auto px-4 py-12">
    <section className="text-center mb-16">
      <h1 className="text-5xl font-bold text-green-700">MealBridge</h1>
      <p className="text-xl text-gray-600">Good Food. Fair Prices. Less Waste.</p>
      <p className="mt-4 text-gray-700">Connect with restaurants, rescue surplus meals, and reduce food waste.</p>
    </section>
    <section className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold">Restaurant Discovery</h2>
        <p className="text-gray-600">Browse restaurants, menus, and cuisines.</p>
      </div>
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold">Surplus Marketplace</h2>
        <p className="text-gray-600">Reserve discounted surplus meals with pickup windows.</p>
      </div>
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold">Order Tracking</h2>
        <p className="text-gray-600">Track regular orders from pending to completed.</p>
      </div>
    </section>
    <section className="mb-16">
      <h2 className="text-2xl font-bold mb-4">How MealBridge Works</h2>
      <ol className="list-decimal list-inside space-y-2 text-gray-700">
        <li>Create an account as customer, restaurant owner, or admin.</li>
        <li>Browse restaurants and menus.</li>
        <li>Place regular orders or reserve surplus meals.</li>
        <li>Restaurant owners manage orders and surplus listings.</li>
        <li>Admins approve restaurants and monitor activity.</li>
      </ol>
    </section>
  </div>
);

export default Home;

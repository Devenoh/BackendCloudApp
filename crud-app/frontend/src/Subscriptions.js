import React from 'react';

const plans = [
  { level: 1, title: 'Free', products: 5 },
  { level: 2, title: 'Basic plan', products: 10 },
  { level: 3, title: 'Intermediate plan', products: 20 },
  { level: 4, title: 'Premium plan', products: 30 },
];

function Subscriptions({ user, onChangeSubscription, subscriptionError }) {
  return (
    <main className="container mt-4">
      <h1 className="text-center mb-3">Subscriptions</h1>
      <p className="text-center text-muted mb-4">Choose a plan to set your product limit.</p>
      {subscriptionError && <div className="alert alert-danger" role="alert">{subscriptionError}</div>}
      <div className="row g-3">
        {plans.map(plan => (
          <div className="col-12 col-sm-6 col-lg-3" key={plan.level}>
            <div className="card h-100 shadow-sm">
              <div className="card-body text-center d-flex flex-column">
                <h2 className="h5">{plan.title}</h2>
                <p>Up to {plan.products} products</p>
                <button className={`btn mt-auto ${user.level === plan.level ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => onChangeSubscription(plan.level)} aria-pressed={user.level === plan.level}>
                  {user.level === plan.level ? 'Current plan' : 'Choose plan'}</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default Subscriptions;

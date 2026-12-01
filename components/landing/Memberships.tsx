import { money, perMonth, plans, saving } from '@/lib/rules';

/** Plans step up in height like a bar chart: the longer the plan, the taller the tile and the lower the monthly cost. */
export function Memberships() {
  return (
    <section className="memberships" id="memberships" aria-labelledby="memberships-title">
      <div className="memberships-head" data-rise>
        <h2 id="memberships-title" className="section-title">Memberships</h2>
        <p>Four lengths, one price list. Commit longer and each month costs less.</p>
      </div>
      <ol className="plan-steps">
        {plans.map((plan, index) => (
          <li key={plan.id} className={`plan-step plan-step-${index + 1}`} data-rise>
            <div className="plan-body">
              <h3>{plan.name}</h3>
              <p className="plan-price">{money(plan.price)}</p>
              <ul>
                <li>{money(perMonth(plan))} a month</li>
                <li>{saving(plan) ? `${saving(plan)}% less than paying monthly` : 'Pay as you go, month by month'}</li>
                <li>{plan.days} days from your start date</li>
                <li>WhatsApp reminder before it ends</li>
              </ul>
            </div>
            <a className="plan-action" href="#visit" data-plan={plan.id}>
              Enquire about {plan.name}
            </a>
          </li>
        ))}
      </ol>
      <p className="memberships-note">Ask at the front desk about personal training and coaching packages.</p>
    </section>
  );
}

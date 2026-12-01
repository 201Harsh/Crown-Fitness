import Image from 'next/image';
import { money, perMonth, plans, saving } from '@/lib/rules';

const words = (text: string) => text.split(' ').map((word, index) => <span key={index} className="word">{word} </span>);

export function Manifesto() {
  return (
    <section className="manifesto" aria-labelledby="manifesto-title">
      <h2 id="manifesto-title" className="sr-only">About Crown Fitness</h2>
      <p className="manifesto-text" data-words>
        {words('Crown Fitness is Anand’s biggest gym: sixteen thousand square feet across the top two floors of H.R. Stone. Imported equipment, an open-air rooftop, steam and sauna, and coaches who plan the work with you. Built for people who show up.')}
      </p>
    </section>
  );
}

const styles = ['Hyrox-style', 'Functional', 'CrossFit-style', 'Group workouts', 'Yoga', 'Zumba'];

export function Facilities() {
  return (
    <section className="facilities" id="club" aria-labelledby="club-title">
      <div className="section-head">
        <h2 id="club-title" data-reveal>Everything a serious<br />training day needs</h2>
        <p data-reveal>Lift, sweat, train under open sky, then recover properly. All of it on one membership, in an air-conditioned club.</p>
      </div>
      <div className="bento">
        <article className="tile tile-photo b-strength" data-tile>
          <div className="tile-media" data-parallax><Image src="/assets/strength.webp" alt="A member curling a dumbbell on the strength floor" fill sizes="(max-width: 760px) 100vw, 58vw" /></div>
          <div className="tile-body"><span className="tag">Strength floor</span><h3>Premium imported equipment, free weights and resistance machines.</h3></div>
        </article>
        <article className="tile b-size" data-tile>
          <p className="tile-label">Anand’s biggest gym</p>
          <p className="stat"><span className="stat-num" data-count="16000">16,000</span><span className="stat-unit">sq. ft.</span></p>
          <p className="tile-note">across the 4th and 5th floors</p>
        </article>
        <article className="tile b-days" data-tile>
          <h3>Open six days a week</h3>
          <ol className="week" aria-label="Opening days">
            {['M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <li key={index}>{day}</li>)}
            <li className="is-closed" aria-label="Sunday, closed">S</li>
          </ol>
          <p className="tile-note">Monday to Saturday</p>
        </article>
        <article className="tile b-styles" data-tile>
          <h3>Six ways to train</h3>
          <ul className="chips">{styles.map((style) => <li key={style}>{style}</li>)}</ul>
        </article>
        <article className="tile tile-photo b-rooftop" data-tile>
          <div className="tile-media" data-parallax><Image src="/assets/campaign-rooftop.webp" alt="The rooftop training rig at sunset" fill sizes="(max-width: 760px) 100vw, 40vw" /></div>
          <div className="tile-body"><span className="tag">Open-air rooftop</span><h3>Rise above the ordinary.</h3></div>
        </article>
        <article className="tile tile-photo b-recovery" data-tile>
          <div className="tile-media" data-parallax><Image src="/assets/campaign-recovery.webp" alt="The timber sauna" fill sizes="(max-width: 760px) 100vw, 34vw" /></div>
          <div className="tile-body"><span className="tag">Steam &amp; sauna</span><h3>Recover in comfort.</h3></div>
        </article>
        <article className="tile b-cafe" data-tile>
          <h3>Crown Café</h3>
          <p className="tile-note">Refresh before or after your workout.</p>
        </article>
        <article className="tile b-lockers" data-tile>
          <h3>Lockers &amp; showers</h3>
          <p className="tile-note">Train before work and leave ready for it.</p>
        </article>
      </div>
    </section>
  );
}

export function Marquee() {
  const items = ['Strength', 'Hyrox-style', 'Functional', 'CrossFit-style', 'Yoga', 'Zumba', 'Rooftop', 'Steam', 'Sauna'];
  const row = items.map((item) => <span key={item}>{item}<i aria-hidden="true" /></span>);
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track" data-marquee>{row}{row}</div>
    </div>
  );
}

const spaces = [
  ['campaign-strength', 'Strength floor', 'Racks, platforms, dumbbells and resistance machines for every muscle group.'],
  ['campaign-cardio', 'Cardio & classes', 'Treadmills and conditioning kit, with yoga, Zumba and group workouts through the week.'],
  ['campaign-rooftop', 'Open-air rooftop', 'Rigs, rings and turf above Anand for functional and Hyrox-style training.'],
  ['campaign-recovery', 'Recovery', 'Steam room and sauna, lockers and showers, and Crown Café on your way out.'],
] as const;

export function Tour() {
  return (
    <section className="tour" id="tour" aria-labelledby="tour-title">
      <div className="tour-pin">
        <div className="tour-head">
          <h2 id="tour-title" data-reveal>Walk the club</h2>
          <div className="tour-progress" aria-hidden="true"><span data-tour-bar /></div>
        </div>
        <div className="tour-track" data-tour-track>
          {spaces.map(([image, name, text]) => (
            <article key={name} className="tour-panel">
              <div className="tour-media"><Image src={`/assets/${image}.webp`} alt="" fill sizes="(max-width: 760px) 86vw, 70vw" data-tour-img /></div>
              <div className="tour-caption"><h3>{name}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const coaching = [
  ['Personal training', 'One-on-one training with technique and form, goal-oriented programming and progress monitoring.', '/assets/strength.webp'],
  ['Diet & nutrition guidance', 'Balanced, sustainable eating habits that support the work you put in on the floor.', '/assets/cardio.webp'],
  ['Body composition analysis', 'Know your starting point: body fat and muscle mass insights, re-tested as you progress.', '/assets/gym.webp'],
  ['Group workouts', 'Yoga, Zumba and group conditioning for when you want the energy of a room.', '/assets/hero.webp'],
] as const;

export function Coaching() {
  return (
    <section className="coaching" id="coaching" aria-labelledby="coaching-title">
      <div className="coaching-intro">
        <h2 id="coaching-title" data-reveal>Your goals.<br />Your journey.<br />Your crown.</h2>
        <p data-reveal>Every member is different. Coaching at Crown is planned around your goals, your ability and your week.</p>
        <ol className="journey" data-reveal>
          {['Assess', 'Plan', 'Train', 'Track', 'Evolve'].map((step) => <li key={step}>{step}</li>)}
        </ol>
        <a className="button button-quiet" href="#visit">Ask about coaching</a>
      </div>
      <div className="stack">
        {coaching.map(([title, text, image]) => (
          <article key={title} className="stack-card" data-stack>
            <div className="stack-copy"><h3>{title}</h3><p>{text}</p></div>
            <div className="stack-media"><Image src={image} alt="" fill sizes="(max-width: 760px) 100vw, 30vw" /></div>
          </article>
        ))}
      </div>
    </section>
  );
}

const taglines = ['Start your journey', 'Build your momentum', 'Commit to progress', 'Make fitness your lifestyle'];

export function Memberships() {
  return (
    <section className="memberships" id="memberships" aria-labelledby="memberships-title">
      <div className="section-head section-head-centre">
        <h2 id="memberships-title" data-reveal>Choose your term</h2>
        <p data-reveal>One price list, four lengths. Commit longer and every month costs less.</p>
      </div>
      <ul className="plans">
        {plans.map((plan, index) => (
          <li key={plan.id} className={index === 3 ? 'plan plan-featured' : 'plan'} data-plan-card>
            {index === 3 && <span className="plan-badge">Best value</span>}
            <h3>{plan.name}</h3>
            <p className="plan-tagline">{taglines[index]}</p>
            <p className="plan-price"><span data-count={plan.price}>{money(plan.price)}</span></p>
            <p className="plan-month">{money(perMonth(plan))} a month{saving(plan) ? <span className="save">Save {saving(plan)}%</span> : null}</p>
            <ul>
              <li>{plan.days} days from your start date</li>
              <li>Every floor, class and the rooftop</li>
              <li>WhatsApp reminder before it ends</li>
            </ul>
            <a className={index === 3 ? 'button button-gold' : 'button button-quiet'} href="#visit" data-plan={plan.id}>Enquire</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

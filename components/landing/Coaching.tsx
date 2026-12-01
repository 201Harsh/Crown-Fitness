import Image from 'next/image';

function Inline({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="inline-photo">
      <Image src={src} alt={alt} fill sizes="120px" />
    </span>
  );
}

const extras = [
  'Personal training, one-on-one',
  'Body composition assessments',
  'Nutrition guidance',
  'Yoga, Zumba and group workouts',
  'Steam room and sauna',
  'Lockers, showers and Crown Café',
];

export function Coaching() {
  return (
    <section className="coaching" id="coaching" aria-labelledby="coaching-title">
      <h2 id="coaching-title" className="section-title" data-rise>Coaching</h2>
      <p className="coaching-text" data-rise>
        Work one-on-one with a personal trainer <Inline src="/assets/strength.webp" alt="A member training with dumbbells" />,
        start from real numbers with a body composition assessment <Inline src="/assets/gym.webp" alt="The Crown Fitness gym floor" />,
        and find your people in yoga, Zumba and group workouts <Inline src="/assets/cardio.webp" alt="A member on the cardio floor" />.
      </p>
      <div className="coaching-aside" data-rise>
        <ul className="plate-list">
          {extras.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <div className="coaching-cta">
          <p>Ask about coaching when you visit. The team will match you with a trainer for your goal.</p>
          <a className="button button-primary" href="#visit">Book a visit</a>
        </div>
      </div>
    </section>
  );
}

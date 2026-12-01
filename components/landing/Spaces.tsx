'use client';

import Image from 'next/image';
import { useState } from 'react';

const spaces = [
  {
    id: 'strength', name: 'Strength floor', image: '/assets/campaign-strength.webp',
    alt: 'An athlete deadlifting on the strength floor',
    detail: 'Imported racks, free weights and resistance machines for every muscle group.',
  },
  {
    id: 'cardio', name: 'Cardio & classes', image: '/assets/campaign-cardio.webp',
    alt: 'Members running on treadmills on the cardio floor',
    detail: 'Treadmills and conditioning kit, with yoga, Zumba and group workouts through the week.',
  },
  {
    id: 'rooftop', name: 'Open-air rooftop', image: '/assets/campaign-rooftop.webp',
    alt: 'The rooftop training rig at sunset above Anand',
    detail: 'Rigs, rings and turf above the city for functional and hybrid training.',
  },
  {
    id: 'recovery', name: 'Recovery', image: '/assets/campaign-recovery.webp',
    alt: 'The timber sauna with warm lighting',
    detail: 'Steam room and sauna, lockers and showers, and Crown Café on your way out.',
  },
] as const;

export function Spaces() {
  const [active, setActive] = useState(0);
  const current = spaces[active];

  return (
    <section className="spaces" id="club" aria-labelledby="club-title">
      <div className="spaces-index" data-rise>
        <h2 id="club-title" className="spaces-heading">The club</h2>
        <ul className="spaces-list">
          {spaces.map((space, index) => (
            <li key={space.id}>
              <button
                type="button"
                aria-pressed={index === active}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                {space.name}
              </button>
            </li>
          ))}
        </ul>
        <p className="spaces-detail" aria-live="polite">{current.detail}</p>
      </div>
      <figure className="plate" data-rise>
        <div className="plate-photo">
          {spaces.map((space, index) => (
            <Image
              key={space.id}
              src={space.image}
              alt={space.alt}
              fill
              sizes="(max-width: 760px) 86vw, 46vw"
              className={index === active ? 'is-shown' : undefined}
              aria-hidden={index !== active}
            />
          ))}
        </div>
        <figcaption className="sr-only">{current.name}</figcaption>
      </figure>
    </section>
  );
}

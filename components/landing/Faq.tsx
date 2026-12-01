const questions = [
  ['Can I see the club before I join?', 'Yes. Book a visit with the form below or message us on WhatsApp, and the team will show you both floors and the rooftop.'],
  ['When is Crown Fitness open?', 'Monday to Saturday. Call the front desk on +91 81415 21111 for today’s timings.'],
  ['What can I train at the club?', 'Strength and free weights, cardio, the open-air rooftop, and yoga, Zumba and group workouts. Steam room, sauna, lockers and showers are on site.'],
  ['Do you offer personal training?', 'Yes. One-on-one coaching, nutrition guidance and body composition assessments are available. Ask about them on your visit.'],
  ['Where exactly are you?', '4th and 5th Floor, H.R. Stone, near Croma on A.V. Road, Anand.'],
] as const;

export function Faq() {
  return (
    <section className="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" className="section-title" data-rise>Before you visit</h2>
      <div className="faq-list">
        {questions.map(([question, answer], index) => (
          <details key={question} className="faq-item" open={index === 0} data-rise>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

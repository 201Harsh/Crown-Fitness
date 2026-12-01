import { dateAfter, plans, today } from './rules.mjs';

const collections = ['members', 'periods', 'visits', 'payments', 'leads', 'messages', 'staff', 'salaries', 'expenses',
  'classes', 'challenges', 'tasks', 'products', 'invoices', 'campaigns', 'workouts', 'log'];

function emptyWorkspace(demo) {
  const data = Object.fromEntries(collections.map((name) => [name, []]));
  data.settings = { enabled: demo, lastRun: null };
  data.gym = {
    name: 'Crown Fitness', address: '4th & 5th Floor, H.R. Stone, Near Croma, A.V. Road, Anand',
    phone: '+91 81415 21111', gstin: '', hours: 'Monday to Saturday',
  };
  return data;
}

// Small deterministic random generator so every demo workspace looks the same.
function seeded(seed) {
  let value = seed;
  return () => {
    value |= 0; value = value + 0x6D2B79F5 | 0;
    let t = Math.imul(value ^ value >>> 15, 1 | value);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const firstNames = ['Harsh', 'Jinal', 'Yash', 'Riddhi', 'Parth', 'Hetvi', 'Om', 'Krupa', 'Jay', 'Mansi', 'Kunal', 'Prachi', 'Smit', 'Tanvi',
  'Rushil', 'Foram', 'Viraj', 'Aditi', 'Hemang', 'Shreya', 'Chirag', 'Bansari', 'Nirav', 'Khushi', 'Ketan', 'Vidhi', 'Tirth', 'Zeel',
  'Aakash', 'Bhavya', 'Darshan', 'Ekta', 'Gaurav', 'Hiral', 'Jash', 'Kinjal', 'Manan', 'Nidhi', 'Pranav', 'Rutvi'];
const lastNames = ['Panchal', 'Modi', 'Chauhan', 'Kothari', 'Rana', 'Dave', 'Prajapati', 'Thakor', 'Sheth', 'Pandya', 'Raval', 'Bhavsar',
  'Contractor', 'Amin', 'Pathak', 'Nayak', 'Barot', 'Doshi', 'Upadhyay', 'Jani', 'Dalal', 'Bhatia', 'Purohit', 'Makwana', 'Acharya'];
const extraNames = Array.from({ length: 118 }, (_, index) => `${firstNames[(index * 7) % firstNames.length]} ${lastNames[(index * 11 + Math.floor(index / firstNames.length)) % lastNames.length]}`)
  .filter((name, index, all) => all.indexOf(name) === index);
const goals = ['Fitness', 'Bodybuilding', 'Fat loss', 'Weight gain', 'Fitness'];
const sources = ['Walk-in', 'Word of mouth', 'Referral', 'Instagram', 'Promotions'];

function seedCore(data, day) {
  const examples = [
    ['Aarav Patel', 'quarterly', 2, true],
    ['Ishita Shah', 'annual', -2, true],
    ['Rohan Desai', 'halfyear', 4, true],
    ['Diya Mehta', 'monthly', 0, false],
    ['Karan Joshi', 'quarterly', -5, true],
    ['Ananya Parmar', 'annual', 215, true],
    ['Neel Trivedi', 'halfyear', 82, true],
    ['Meera Vyas', 'monthly', 17, true],
    ['Dev Bhatt', 'annual', 290, true],
    ['Kavya Gandhi', 'quarterly', 63, true],
    ['Dhruv Soni', 'monthly', 14, false],
    ['Nisha Solanki', 'halfyear', 111, true],
  ];
  for (const [index, [name, plan, expiry, consent]] of examples.entries()) {
    const id = `CF-${101 + index}`;
    const ends = dateAfter(day, expiry);
    const option = plans.find((item) => item.id === plan);
    const starts = dateAfter(ends, 1 - option.days);
    data.members.push({
      id, name, plan, ends, starts, phone: '', consent, joined: starts,
      gender: index % 2 ? 'Female' : 'Male', goal: goals[index % goals.length], source: sources[index % sources.length],
      trainerId: index % 3 === 0 ? 'ST-1' : index % 3 === 1 ? 'ST-3' : '',
    });
    data.periods.push({ id: `period-${id}`, memberId: id, starts, ends, plan });
    data.payments.push({
      id: `CF-P${201 + index}`, memberId: id, name, amount: option.price,
      method: ['UPI', 'Card', 'Cash'][index % 3], date: dateAfter(day, -(index % 12)),
      note: `${option.name} membership`,
    });
  }
  for (const [offset, count] of [5, 7, 4, 8, 6, 9, 6].entries()) {
    const date = dateAfter(day, offset - 6);
    if (new Date(date).getUTCDay() === 0) continue;
    for (let i = 0; i < count; i++) {
      const member = data.members[(i + offset) % data.members.length];
      data.visits.push({
        id: `visit-${offset}-${i}`, memberId: member.id, name: member.name,
        date, time: `${i < 3 ? '07' : '08'}:${String((i * 9 + 3) % 60).padStart(2, '0')}`,
      });
    }
  }
  data.leads.push(
    { id: 'CF-L101', name: 'Saanvi Rao', phone: '', interest: 'Tour', date: day, status: 'New', source: 'Website' },
    { id: 'CF-L102', name: 'Arjun Thakkar', phone: '', interest: '6 Months', date: dateAfter(day, -2), status: 'Contacted', source: 'Website' },
  );
}

// Everything beyond the original sample: history, staff, finances and programmes.
function seedExtended(data, day) {
  const random = seeded(2026);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const methods = ['UPI', 'UPI', 'UPI', 'Card', 'Cash', 'Bank transfer'];

  data.staff.push(
    { id: 'ST-1', name: 'Vikram Rathod', role: 'Trainer', speciality: 'Strength & hypertrophy', salary: 30000, joined: dateAfter(day, -640), active: true },
    { id: 'ST-2', name: 'Pooja Chauhan', role: 'Trainer', speciality: 'Yoga & mobility', salary: 24000, joined: dateAfter(day, -410), active: true },
    { id: 'ST-3', name: 'Sahil Mistry', role: 'Trainer', speciality: 'Functional & rooftop conditioning', salary: 25000, joined: dateAfter(day, -300), active: true },
    { id: 'ST-4', name: 'Riya Kapadia', role: 'Trainer', speciality: 'Zumba & group workouts', salary: 22000, joined: dateAfter(day, -220), active: true },
    { id: 'ST-5', name: 'Mihir Shah', role: 'Manager', speciality: 'Operations', salary: 35000, joined: dateAfter(day, -700), active: true },
    { id: 'ST-6', name: 'Hetal Panchal', role: 'Front desk', speciality: 'Memberships & billing', salary: 16000, joined: dateAfter(day, -380), active: true },
    { id: 'ST-7', name: 'Ramesh Vaghela', role: 'Housekeeping', speciality: 'Facility upkeep', salary: 11000, joined: dateAfter(day, -520), active: true },
  );

  // Members with up to six months of payment history, so trends have shape.
  extraNames.forEach((name, index) => {
    const id = `CF-${113 + index}`;
    const plan = pick(['monthly', 'monthly', 'quarterly', 'quarterly', 'halfyear', 'annual']);
    const option = plans.find((item) => item.id === plan);
    const joinedAgo = 8 + Math.floor(random() * 360);
    let starts = dateAfter(day, -joinedAgo);
    let ends = dateAfter(starts, option.days - 1);
    const joined = starts;
    let receipt = 0;
    const pay = (date, note) => {
      data.payments.push({
        id: `CF-P${300 + index * 10 + receipt++}`, memberId: id, name, amount: option.price,
        method: pick(methods), date, note: `${option.name} ${note}`,
      });
    };
    pay(starts, 'membership');
    data.periods.push({ id: `period-${id}-0`, memberId: id, starts, ends, plan });
    let renewals = 0;
    const lapses = random() < .1;
    while (ends < day && !(lapses && renewals > 0)) {
      starts = dateAfter(ends, 1);
      ends = dateAfter(starts, option.days - 1);
      if (starts > day) break;
      pay(starts, 'renewal');
      data.periods.push({ id: `period-${id}-${++renewals}`, memberId: id, starts, ends, plan });
    }
    data.members.push({
      id, name, plan, starts, ends, phone: '', consent: random() > .15, joined,
      gender: index % 2 ? 'Female' : 'Male', goal: pick(goals), source: pick(sources),
      trainerId: random() < .4 ? pick(['ST-1', 'ST-2', 'ST-3', 'ST-4']) : '',
    });
  });

  // Four weeks of check-ins with morning and evening peaks.
  const active = data.members.filter((member) => member.ends >= dateAfter(day, -28));
  const hours = [6, 6, 7, 7, 7, 8, 8, 9, 10, 11, 12, 16, 17, 18, 18, 19, 19, 19, 20, 20, 21];
  const nowHour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  for (let offset = 27; offset >= 0; offset--) {
    const date = dateAfter(day, -offset);
    if (new Date(date).getUTCDay() === 0) continue;
    // Today only has the check-ins that would have happened so far.
    const todayHours = hours.filter((hour) => hour < nowHour);
    if (offset === 0 && !todayHours.length) continue;
    const count = offset === 0 ? Math.round(52 * todayHours.length / hours.length) : 42 + Math.floor(random() * 22);
    const seen = new Set();
    for (let i = 0; i < count; i++) {
      const member = pick(active);
      if (seen.has(member.id)) continue;
      seen.add(member.id);
      const hour = pick(offset === 0 ? todayHours : hours);
      data.visits.push({
        id: `visit-h${offset}-${i}`, memberId: member.id, name: member.name, date,
        time: `${String(hour).padStart(2, '0')}:${String(Math.floor(random() * 60)).padStart(2, '0')}`,
      });
    }
  }

  const leadSeed = [
    ['Aryan Kothari', 'Instagram', 'Trial scheduled', '3 Months', -1, 1],
    ['Sneha Desai', 'Walk-in', 'Trial done', '12 Months', -3, 0],
    ['Malhar Joshi', 'Referral', 'Contacted', 'Tour', -4, 2],
    ['Isha Bhatt', 'WhatsApp', 'New', '1 Month', 0, 0],
    ['Rahul Vora', 'Phone call', 'Lost', '6 Months', -12, null],
    ['Komal Shah', 'Website', 'Converted', '3 Months', -9, null],
    ['Devansh Patel', 'Instagram', 'Contacted', '12 Months', -2, 3],
    ['Nidhi Parikh', 'Walk-in', 'New', 'Tour', -1, 1],
    ['Raj Solanki', 'Referral', 'Trial scheduled', '6 Months', -5, 0],
    ['Tanya Mehta', 'Website', 'Lost', 'Tour', -20, null],
  ];
  leadSeed.forEach(([name, source, status, interest, ago, follow], index) => {
    data.leads.push({
      id: `CF-L${110 + index}`, name, phone: '', interest, date: dateAfter(day, ago), status, source,
      followUp: follow === null ? '' : dateAfter(day, follow), notes: '',
    });
  });

  const month = (back) => dateAfter(day, -30 * back).slice(0, 7);
  for (const back of [6, 5, 4, 3, 2, 1]) {
    for (const person of data.staff) {
      data.salaries.push({
        id: `SAL-${person.id}-${back}`, staffId: person.id, name: person.name, amount: person.salary,
        month: month(back), date: `${month(back)}-28` > day ? day : `${month(back)}-28`, method: 'Bank transfer',
      });
    }
  }

  const expenseSeed = [
    ['Electricity bill', 'Utilities', 38500, 'Bank transfer', 'MGVCL', -6],
    ['Cable pulley replacement', 'Maintenance', 6200, 'UPI', 'FitServ Anand', -9],
    ['Instagram promotion', 'Marketing', 8000, 'Card', 'Meta', -11],
    ['Cleaning supplies', 'Supplies', 3400, 'Cash', 'Local vendor', -14],
    ['Gym management software', 'Software', 2499, 'Card', 'Subscription', -15],
    ['Water and drinking supply', 'Utilities', 2100, 'UPI', 'Aqua Services', -18],
    ['Kettlebell set (8–32 kg)', 'Equipment', 46500, 'Bank transfer', 'Equipment supplier', -24],
    ['Electricity bill', 'Utilities', 41200, 'Bank transfer', 'MGVCL', -36],
    ['Treadmill annual service', 'Maintenance', 12800, 'Bank transfer', 'FitServ Anand', -40],
    ['Flyers and standees', 'Marketing', 5600, 'UPI', 'Print shop', -44],
    ['Sauna heater check', 'Maintenance', 4500, 'Cash', 'Wellness tech', -52],
    ['Electricity bill', 'Utilities', 39800, 'Bank transfer', 'MGVCL', -66],
    ['Towels and locker supplies', 'Supplies', 7200, 'UPI', 'Local vendor', -71],
    ['Gym management software', 'Software', 2499, 'Card', 'Subscription', -45],
    ['Rooftop turf repair', 'Maintenance', 9600, 'Bank transfer', 'Turf contractor', -2],
    ['Protein stock purchase', 'Supplies', 18400, 'Bank transfer', 'Nutrition distributor', -1],
  ];
  // Recurring monthly bills further back, so six-month charts have costs every month.
  for (const ago of [96, 126, 156, 186]) {
    expenseSeed.push(['Electricity bill', 'Utilities', 36000 + Math.floor(random() * 6000), 'Bank transfer', 'MGVCL', -ago]);
    expenseSeed.push(['Gym management software', 'Software', 2499, 'Card', 'Subscription', -(ago - 9)]);
    expenseSeed.push([pick(['Cable and pulley service', 'Upholstery repair', 'Mirror replacement']), 'Maintenance', 4000 + Math.floor(random() * 9000), 'UPI', 'FitServ Anand', -(ago + 6)]);
  }
  expenseSeed.forEach(([description, category, amount, method, vendor, ago], index) => {
    data.expenses.push({ id: `EXP-${101 + index}`, description, category, amount, method, vendor, date: dateAfter(day, ago) });
  });

  const classSeed = [
    ['Rooftop HIIT', 'ST-3', [1, 3, 5], '06:30', 45, 16],
    ['Morning yoga', 'ST-2', [1, 2, 3, 4, 5], '07:00', 60, 20],
    ['Strength fundamentals', 'ST-1', [2, 4], '19:30', 60, 12],
    ['Zumba', 'ST-4', [1, 3, 5], '18:30', 50, 25],
    ['Mobility & stretch', 'ST-2', [6], '08:00', 45, 20],
    ['Hybrid conditioning', 'ST-3', [2, 4, 6], '18:00', 50, 16],
  ];
  classSeed.forEach(([name, trainerId, days, time, duration, capacity], index) => {
    for (const weekday of days) {
      const booked = Math.min(capacity, Math.floor(capacity * (.45 + random() * .55)));
      data.classes.push({ id: `CL-${index}-${weekday}`, name, trainerId, day: weekday, time, duration, capacity, booked });
    }
  });

  const pickMembers = (count) => [...data.members].sort(() => random() - .5).slice(0, count);
  data.challenges.push(
    {
      id: 'CH-101', name: 'December consistency', type: 'Attendance', starts: `${day.slice(0, 7)}-01`,
      ends: dateAfter(`${day.slice(0, 7)}-01`, 30), target: 20, unit: 'visits', prize: 'Crown Fitness hoodie',
      participants: pickMembers(14).map((member) => ({ memberId: member.id, name: member.name, progress: Math.floor(random() * 18) })),
    },
    {
      id: 'CH-102', name: '100 km treadmill club', type: 'Custom', starts: dateAfter(day, -20), ends: dateAfter(day, 40),
      target: 100, unit: 'km', prize: 'Featured on Crown Instagram',
      participants: pickMembers(9).map((member) => ({ memberId: member.id, name: member.name, progress: Math.floor(random() * 70) })),
    },
    {
      id: 'CH-103', name: 'New year fat-loss sprint', type: 'Weight loss', starts: dateAfter(day, 30), ends: dateAfter(day, 90),
      target: 5, unit: 'kg', prize: 'Free body composition reassessment', participants: [],
    },
  );

  data.tasks.push(
    { id: 'TK-1', title: 'Call members whose membership expired this week', assignee: 'ST-6', due: day, priority: 'High', done: false },
    { id: 'TK-2', title: 'Book treadmill 3 belt service', assignee: 'ST-5', due: dateAfter(day, 2), priority: 'Medium', done: false },
    { id: 'TK-3', title: 'Restock whey protein (chocolate)', assignee: 'ST-6', due: dateAfter(day, 1), priority: 'Medium', done: false },
    { id: 'TK-4', title: 'Rooftop turf deep clean', assignee: 'ST-7', due: dateAfter(day, 4), priority: 'Low', done: false },
    { id: 'TK-5', title: 'Plan January class timetable', assignee: 'ST-5', due: dateAfter(day, 7), priority: 'Low', done: false },
    { id: 'TK-6', title: 'Follow up on trial visitors from Saturday', assignee: 'ST-6', due: dateAfter(day, -1), priority: 'High', done: true },
  );

  data.products.push(
    { id: 'SP-1', name: 'Whey protein 1 kg', price: 3299, gst: 18, stock: 4 },
    { id: 'SP-2', name: 'Creatine monohydrate 250 g', price: 1199, gst: 18, stock: 16 },
    { id: 'SP-3', name: 'BCAA 300 g', price: 1499, gst: 18, stock: 9 },
    { id: 'SP-4', name: 'Pre-workout 30 servings', price: 1899, gst: 18, stock: 7 },
    { id: 'SP-5', name: 'Protein bar', price: 120, gst: 18, stock: 48 },
    { id: 'SP-6', name: 'Crown shaker bottle', price: 349, gst: 18, stock: 22 },
  );
  [['SP-1', 1, -1], ['SP-5', 6, -2], ['SP-2', 1, -4], ['SP-6', 2, -6], ['SP-3', 1, -9]].forEach(([productId, qty, ago], index) => {
    const product = data.products.find((item) => item.id === productId);
    const member = data.members[(index * 5) % data.members.length];
    const subtotal = Math.round(product.price * qty / (1 + product.gst / 100));
    data.invoices.push({
      id: `GST-${1001 + index}`, memberId: member.id, customer: member.name, date: dateAfter(day, ago), method: pick(methods),
      lines: [{ productId, name: product.name, qty, price: product.price, gst: product.gst }],
      subtotal, tax: product.price * qty - subtotal, total: product.price * qty,
    });
  });

  data.campaigns.push(
    { id: 'CMP-1', name: 'Rooftop HIIT launch', audience: 'Active members', message: 'Hi {{name}}, Rooftop HIIT now runs Mon, Wed and Fri at 6:30 am. Book your spot at the front desk.', recipients: 31, date: dateAfter(day, -10), status: 'Simulated' },
    { id: 'CMP-2', name: 'We miss you', audience: 'Expired members', message: 'Hi {{name}}, we would love to see you back at Crown Fitness. Reply to this message to renew.', recipients: 6, date: dateAfter(day, -3), status: 'Simulated' },
  );

  data.workouts.push(
    { id: 'WK-1', name: 'Foundation full body', program: 'Fitness', level: 'Beginner', days: 3, exercises: ['Goblet squat 3×12', 'Dumbbell bench press 3×10', 'Seated cable row 3×12', 'Romanian deadlift 3×10', 'Plank 3×40 s'], members: ['CF-104', 'CF-111', 'CF-118'] },
    { id: 'WK-2', name: 'Push / pull / legs', program: 'Bodybuilding', level: 'Intermediate', days: 6, exercises: ['Barbell bench press 4×8', 'Weighted pull-up 4×6', 'Back squat 4×8', 'Overhead press 3×10', 'Barbell row 3×10', 'Leg press 3×12'], members: ['CF-101', 'CF-109', 'CF-113', 'CF-121'] },
    { id: 'WK-3', name: 'Fat-loss conditioning', program: 'Fat loss', level: 'All levels', days: 4, exercises: ['Kettlebell swing 4×15', 'Rower intervals 8×250 m', 'Walking lunge 3×20', 'Battle ropes 6×30 s', 'Incline walk 20 min'], members: ['CF-103', 'CF-107', 'CF-116'] },
    { id: 'WK-4', name: 'Lean mass gain', program: 'Weight gain', level: 'Beginner', days: 4, exercises: ['Trap-bar deadlift 4×6', 'Incline dumbbell press 4×10', 'Lat pulldown 4×10', 'Leg press 4×12', 'Cable curls 3×12'], members: ['CF-112'] },
  );

  const stamp = (ago, text) => data.log.push({ time: new Date(Date.parse(`${dateAfter(day, -ago)}T05:30:00Z`)).toISOString(), text });
  stamp(0, 'Sample workspace prepared for Crown Fitness.');
  stamp(1, 'Hetal Panchal recorded 4 payments at the front desk.');
  stamp(2, 'Vikram Rathod assigned Push / pull / legs to 2 members.');
  stamp(3, 'Campaign “We miss you” simulated for 6 expired members.');
}

export function newWorkspace(demo) {
  const data = emptyWorkspace(demo);
  if (!demo) return data;
  const day = today();
  seedCore(data, day);
  seedExtended(data, day);
  return data;
}

// Older saved workspaces predate the extended modules: fill in what is missing.
// Returns true when the workspace changed and should be saved.
export function upgradeWorkspace(data, demo) {
  if (Array.isArray(data.staff) && data.gym) return false;
  const fresh = newWorkspace(demo);
  const seedLeads = new Set(fresh.leads.map((lead) => lead.id));
  const visitorLeads = (data.leads || []).filter((lead) => !seedLeads.has(lead.id));
  if (demo) {
    for (const key of Object.keys(data)) delete data[key];
    Object.assign(data, fresh, { leads: [...visitorLeads, ...fresh.leads] });
  } else {
    for (const [key, value] of Object.entries(fresh)) data[key] ??= value;
  }
  return true;
}

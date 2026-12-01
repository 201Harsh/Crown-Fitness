/**
 * The rest of a running gym, modelled on the Gymkhana (Fitness360) admin modules:
 * staff and trainers, payroll, expenses, the class timetable, supplements with GST invoices,
 * WhatsApp campaigns, admin tasks, workout plans and member challenges. Sample data only.
 */
import { dateAfter } from './rules.ts';

export type Staff = { id: string; name: string; role: 'Trainer' | 'Manager' | 'Front desk' | 'Housekeeping'; speciality: string; salary: number; joined: string; active: boolean };
export type Salary = { id: string; staffId: string; name: string; amount: number; month: string; date: string };
export type Expense = { id: string; description: string; category: string; amount: number; date: string };
export type GymClass = { id: string; name: string; trainerId: string; day: number; time: string; duration: number; capacity: number; booked: number };
export type Product = { id: string; name: string; price: number; gst: number; stock: number };
export type Invoice = { id: string; customer: string; product: string; qty: number; total: number; tax: number; date: string };
export type Campaign = { id: string; name: string; audience: string; message: string; recipients: number; date: string };
export type Task = { id: string; title: string; assignee: string; due: string; priority: 'High' | 'Medium' | 'Low'; done: boolean };
export type Workout = { id: string; name: string; goal: string; level: string; days: number; exercises: string[]; members: string[] };
export type Challenge = { id: string; name: string; unit: string; target: number; starts: string; ends: string; prize: string; participants: { memberId: string; name: string; progress: number }[] };

export type Extras = {
  staff: Staff[]; salaries: Salary[]; expenses: Expense[]; classes: GymClass[]; products: Product[]; invoices: Invoice[];
  campaigns: Campaign[]; tasks: Task[]; workouts: Workout[]; challenges: Challenge[];
};

export function sampleExtras(day: string, members: { id: string; name: string }[], random: () => number): Extras {
  const staff: Staff[] = [
    { id: 'ST-1', name: 'Vikram Rathod', role: 'Trainer', speciality: 'Strength & hypertrophy', salary: 30000, joined: dateAfter(day, -640), active: true },
    { id: 'ST-2', name: 'Pooja Chauhan', role: 'Trainer', speciality: 'Yoga & mobility', salary: 24000, joined: dateAfter(day, -410), active: true },
    { id: 'ST-3', name: 'Sahil Mistry', role: 'Trainer', speciality: 'Hyrox-style & functional', salary: 25000, joined: dateAfter(day, -300), active: true },
    { id: 'ST-4', name: 'Riya Kapadia', role: 'Trainer', speciality: 'Zumba & group workouts', salary: 22000, joined: dateAfter(day, -220), active: true },
    { id: 'ST-5', name: 'Mihir Shah', role: 'Manager', speciality: 'Operations', salary: 35000, joined: dateAfter(day, -700), active: true },
    { id: 'ST-6', name: 'Hetal Panchal', role: 'Front desk', speciality: 'Memberships & billing', salary: 16000, joined: dateAfter(day, -380), active: true },
    { id: 'ST-7', name: 'Ramesh Vaghela', role: 'Housekeeping', speciality: 'Facility upkeep', salary: 11000, joined: dateAfter(day, -520), active: true },
  ];

  const monthOf = (back: number) => {
    const [y, m] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 7);
  };
  const salaries: Salary[] = [1, 2, 3].flatMap((back) => staff.map((person) => ({
    id: `SAL-${person.id}-${back}`, staffId: person.id, name: person.name, amount: person.salary, month: monthOf(back), date: `${monthOf(back)}-28`,
  })));

  const expenses: Expense[] = ([
    ['Electricity bill', 'Utilities', 38500, -6], ['Cable pulley replacement', 'Maintenance', 6200, -9], ['Instagram promotion', 'Marketing', 8000, -11],
    ['Cleaning supplies', 'Supplies', 3400, -14], ['Gym software', 'Software', 2499, -15], ['Kettlebell set', 'Equipment', 46500, -24],
    ['Electricity bill', 'Utilities', 41200, -36], ['Treadmill service', 'Maintenance', 12800, -40], ['Protein stock purchase', 'Supplies', 18400, -2],
  ] as const).map(([description, category, amount, ago], index) => ({ id: `EXP-${101 + index}`, description, category, amount, date: dateAfter(day, ago) }));

  const classes: GymClass[] = ([
    ['Rooftop HIIT', 'ST-3', [1, 3, 5], '06:30', 45, 16], ['Morning yoga', 'ST-2', [1, 2, 3, 4, 5], '07:00', 60, 20],
    ['Strength basics', 'ST-1', [2, 4], '19:30', 60, 12], ['Zumba', 'ST-4', [1, 3, 5], '18:30', 50, 25],
    ['Hyrox-style circuit', 'ST-3', [2, 4, 6], '18:00', 50, 16], ['Mobility', 'ST-2', [6], '08:00', 45, 20],
  ] as const).flatMap(([name, trainerId, days, time, duration, capacity], index) => days.map((weekday) => ({
    id: `CL-${index}-${weekday}`, name, trainerId, day: weekday, time, duration, capacity, booked: Math.floor(capacity * (0.45 + random() * 0.55)),
  })));

  const products: Product[] = [
    { id: 'SP-1', name: 'Whey protein 1 kg', price: 3299, gst: 18, stock: 4 },
    { id: 'SP-2', name: 'Creatine 250 g', price: 1199, gst: 18, stock: 16 },
    { id: 'SP-3', name: 'BCAA 300 g', price: 1499, gst: 18, stock: 9 },
    { id: 'SP-4', name: 'Pre-workout', price: 1899, gst: 18, stock: 7 },
    { id: 'SP-5', name: 'Protein bar', price: 120, gst: 18, stock: 48 },
    { id: 'SP-6', name: 'Crown shaker', price: 349, gst: 18, stock: 22 },
  ];
  const invoices: Invoice[] = ([[0, 1, -1], [4, 6, -2], [1, 1, -4], [5, 2, -6], [2, 1, -9]] as const).map(([p, qty, ago], index) => {
    const total = products[p].price * qty;
    return { id: `GST-${1001 + index}`, customer: members[index * 5]?.name ?? 'Walk-in customer', product: products[p].name, qty, total, tax: total - Math.round(total / 1.18), date: dateAfter(day, ago) };
  });

  const campaigns: Campaign[] = [
    { id: 'CMP-1', name: 'Rooftop HIIT launch', audience: 'Active members', message: 'Rooftop HIIT now runs Mon, Wed and Fri at 6:30 am. Book your spot at the front desk.', recipients: 74, date: dateAfter(day, -10) },
    { id: 'CMP-2', name: 'We miss you', audience: 'Ended memberships', message: 'We would love to see you back at Crown Fitness. Reply to renew.', recipients: 8, date: dateAfter(day, -3) },
  ];

  const tasks: Task[] = [
    { id: 'TK-1', title: 'Call members whose membership ended this week', assignee: 'Hetal Panchal', due: day, priority: 'High', done: false },
    { id: 'TK-2', title: 'Book treadmill belt service', assignee: 'Mihir Shah', due: dateAfter(day, 2), priority: 'Medium', done: false },
    { id: 'TK-3', title: 'Restock whey protein', assignee: 'Hetal Panchal', due: dateAfter(day, 1), priority: 'Medium', done: false },
    { id: 'TK-4', title: 'Rooftop turf deep clean', assignee: 'Ramesh Vaghela', due: dateAfter(day, 4), priority: 'Low', done: false },
    { id: 'TK-5', title: 'Follow up on Saturday trial visitors', assignee: 'Hetal Panchal', due: dateAfter(day, -1), priority: 'High', done: true },
  ];

  const pickMembers = (count: number) => [...members].sort(() => random() - 0.5).slice(0, count);
  const workouts: Workout[] = [
    { id: 'WK-1', name: 'Foundation full body', goal: 'General fitness', level: 'Beginner', days: 3, exercises: ['Goblet squat 3×12', 'Dumbbell bench 3×10', 'Cable row 3×12', 'Romanian deadlift 3×10', 'Plank 3×40 s'], members: pickMembers(5).map((m) => m.id) },
    { id: 'WK-2', name: 'Push / pull / legs', goal: 'Muscle gain', level: 'Intermediate', days: 6, exercises: ['Bench press 4×8', 'Pull-up 4×6', 'Back squat 4×8', 'Overhead press 3×10', 'Barbell row 3×10'], members: pickMembers(8).map((m) => m.id) },
    { id: 'WK-3', name: 'Hyrox-style conditioning', goal: 'Fat loss', level: 'All levels', days: 4, exercises: ['Sled push 6×20 m', 'Rower 8×250 m', 'Wall balls 4×20', 'Farmer carry 4×40 m', 'Burpee broad jumps 4×10'], members: pickMembers(6).map((m) => m.id) },
  ];

  const challenges: Challenge[] = [
    { id: 'CH-1', name: 'December consistency', unit: 'visits', target: 20, starts: `${day.slice(0, 7)}-01`, ends: dateAfter(`${day.slice(0, 7)}-01`, 30), prize: 'Crown Fitness hoodie', participants: pickMembers(12).map((m) => ({ memberId: m.id, name: m.name, progress: Math.floor(random() * 18) })) },
    { id: 'CH-2', name: '100 km treadmill club', unit: 'km', target: 100, starts: dateAfter(day, -20), ends: dateAfter(day, 40), prize: 'Featured on Crown Instagram', participants: pickMembers(8).map((m) => ({ memberId: m.id, name: m.name, progress: Math.floor(random() * 80) })) },
  ];

  return { staff, salaries, expenses, classes, products, invoices, campaigns, tasks, workouts, challenges };
}

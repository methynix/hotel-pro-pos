/*
 * Seeds Methynix Software Company with four users and a few months of
 * realistic TZS ledger data. It WIPES all users and tenant data first.
 *
 *   npm run build && SEED_PASSWORD='...' node seed.js
 *
 * The password is read from SEED_PASSWORD (never hardcode it: this file is
 * in git). All ledger rows go through ledgerService, so account balances,
 * the audit log and budgets stay consistent with the transactions.
 */
require('dotenv').config();
const mongoose = require('mongoose');

const { User } = require('./dist/models/User');
const { Organization } = require('./dist/models/Organization');
const { Account } = require('./dist/models/Account');
const { Category } = require('./dist/models/Category');
const { Budget } = require('./dist/models/Budget');
const { Expense } = require('./dist/models/Expense');
const { ledgerService } = require('./dist/services/ledgerService');
const { toMinor } = require('./dist/utils/money');

const PASSWORD = process.env.SEED_PASSWORD;
if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
if (!PASSWORD || PASSWORD.length < 8) throw new Error('Set SEED_PASSWORD (at least 8 characters)');

const COMPANY = 'Methynix Software Company';
const PEOPLE = [
  { name: 'Helen Method', email: 'helen@methynix.com', role: 'admin' },
  { name: 'Chibobo Masudi', email: 'chibobo@methynix.com', role: 'manager' },
  { name: 'Ayman Kapela', email: 'ayman@methynix.com', role: 'operator' },
  { name: 'Abby Masudi', email: 'abby@methynix.com', role: 'viewer' },
];

const CATEGORIES = [
  ['Software Development', 'income'], ['Hosting & Maintenance', 'income'], ['Consulting', 'income'],
  ['Training', 'income'], ['Other Income', 'income'],
  ['Salaries', 'expense'], ['Office Rent', 'expense'], ['Internet & Hosting', 'expense'],
  ['Software Subscriptions', 'expense'], ['Marketing', 'expense'], ['Transport', 'expense'],
  ['Utilities', 'expense'], ['Equipment', 'expense'], ['Taxes & Licences', 'expense'],
  ['Meals & Entertainment', 'expense'],
];

const ACCOUNTS = [
  { key: 'main', name: 'CRDB Business Current', accountNumber: '0152 4417 8801', type: 'checking', opening: 18500000 },
  { key: 'savings', name: 'NMB Reserve Savings', accountNumber: '4021 7788 3302', type: 'savings', opening: 25000000 },
  { key: 'mpesa', name: 'M-Pesa Business Till', accountNumber: '5544 332', type: 'checking', opening: 1800000 },
  { key: 'card', name: 'CRDB Corporate Card', accountNumber: '4539 **** 7712', type: 'credit', opening: 0 },
];

// Deterministic pseudo-random so reruns produce the same books.
let seed = 20261203;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const between = (lo, hi, step = 5000) => Math.round((lo + rand() * (hi - lo)) / step) * step;
const pick = (list) => list[Math.floor(rand() * list.length)];

const CLIENTS = ['Serengeti Logistics', 'Kilimo Bora Co-op', 'Zanzibar Spice Traders', 'Mwanza Fresh Foods',
  'Arusha Safari Hub', 'Dodoma Health Clinic', 'Uhuru Microfinance', 'Tanga Cement Suppliers'];

function buildTransactions(today) {
  const rows = [];
  const add = (date, type, amount, description, extra) => rows.push({ date, type, amount, description, ...extra });
  const day = (y, m, d) => new Date(Date.UTC(y, m, d, 9, 0, 0));
  const MONTHS = [[2026, 7], [2026, 8], [2026, 9], [2026, 10], [2026, 11]]; // Aug to Dec

  for (const [y, m] of MONTHS) {
    const mm = String(m + 1).padStart(2, '0');
    const label = new Date(Date.UTC(y, m, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

    add(day(y, m, 1), 'expense', 1800000, `Office rent, ${label} ${y}`, { cat: 'Office Rent', acct: 'main', method: 'bank_transfer', ref: `RENT-${y}${mm}` });
    add(day(y, m, 2), 'expense', 380000, `Cloud servers and domains, ${label}`, { cat: 'Internet & Hosting', acct: 'card', method: 'card' });
    add(day(y, m, 2), 'expense', 250000, `Fibre internet, ${label}`, { cat: 'Internet & Hosting', acct: 'main', method: 'bank_transfer' });
    add(day(y, m, 3), 'expense', between(380000, 460000), `Dev tools and licences, ${label}`, { cat: 'Software Subscriptions', acct: 'card', method: 'card' });
    add(day(y, m, 5), 'expense', between(150000, 230000), `TANESCO and water, ${label}`, { cat: 'Utilities', acct: 'mpesa', method: 'mobile_money' });
    add(day(y, m, 6), 'income', 2400000, `Hosting and support retainer, ${label}`, { cat: 'Hosting & Maintenance', acct: 'main', method: 'bank_transfer' });

    const projects = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < projects; i++) {
      const client = pick(CLIENTS);
      const d = day(y, m, 4 + Math.floor(rand() * 22));
      const kind = rand();
      if (kind < 0.6) add(d, 'income', between(2200000, 7800000), `Software development: ${client}`, { cat: 'Software Development', acct: 'main', method: 'bank_transfer', ref: `INV-${y}${mm}${i + 1}` });
      else if (kind < 0.85) add(d, 'income', between(900000, 2500000), `Consulting: ${client}`, { cat: 'Consulting', acct: rand() < 0.5 ? 'mpesa' : 'main', method: 'mobile_money' });
      else add(d, 'income', between(1200000, 2800000), `Staff training: ${client}`, { cat: 'Training', acct: 'main', method: 'bank_transfer' });
    }

    for (let i = 0; i < 3; i++) add(day(y, m, 5 + Math.floor(rand() * 20)), 'expense', between(25000, 120000, 2500), pick(['Bolt and Uber to client sites', 'Fuel for company car', 'Bus tickets Dar to Dodoma', 'Airport transfer']), { cat: 'Transport', acct: 'mpesa', method: 'mobile_money' });
    for (let i = 0; i < 2; i++) add(day(y, m, 8 + Math.floor(rand() * 18)), 'expense', between(40000, 160000, 2500), pick(['Team lunch', 'Client meeting refreshments', 'Office tea, coffee and water']), { cat: 'Meals & Entertainment', acct: 'mpesa', method: 'mobile_money' });
    add(day(y, m, 12 + Math.floor(rand() * 6)), 'expense', between(200000, 650000, 10000), pick(['Facebook and Instagram ads', 'Google Ads campaign', 'Event sponsorship and flyers']), { cat: 'Marketing', acct: 'card', method: 'card' });

    add(day(y, m, 20), 'expense', between(900000, 1300000, 10000), `PAYE, SDL and VAT remittance, ${label}`, { cat: 'Taxes & Licences', acct: 'main', method: 'bank_transfer' });
    add(day(y, m, 25), 'expense', 6400000, `Payroll, ${label} ${y} (4 staff)`, { cat: 'Salaries', acct: 'main', method: 'bank_transfer', ref: `PAY-${y}${mm}` });
    add(day(y, m, 26), 'transfer', 3000000, `Monthly reserve top-up, ${label}`, { from: 'main', to: 'savings' });
    add(day(y, m, 27), 'transfer', 1200000, `Corporate card repayment, ${label}`, { from: 'main', to: 'card' });
  }

  add(day(2026, 8, 15), 'expense', 4200000, 'Dell laptops for two new developers', { cat: 'Equipment', acct: 'main', method: 'bank_transfer' });
  add(day(2026, 9, 9), 'expense', 1750000, 'Annual business licence and BRELA filing', { cat: 'Taxes & Licences', acct: 'main', method: 'bank_transfer' });
  add(day(2026, 10, 14), 'expense', 980000, 'Network switch and office router', { cat: 'Equipment', acct: 'main', method: 'bank_transfer' });
  add(day(2026, 10, 18), 'income', 12500000, 'Software development: Uhuru Microfinance loan app (milestone 2)', { cat: 'Software Development', acct: 'main', method: 'bank_transfer', ref: 'INV-202611-UMF' });

  // Keep only what has already happened; the future (rest of Dec) is not booked yet.
  const booked = rows.filter((r) => r.date <= today);
  // Recent invoices still waiting to be paid.
  booked.push({ date: new Date(today.getTime() - 2 * 86400000), type: 'income', amount: 5600000, description: 'Software development: Kilimo Bora Co-op (invoice unpaid)', cat: 'Software Development', acct: 'main', method: 'bank_transfer', status: 'pending', ref: 'INV-202612-KBC' });
  booked.push({ date: new Date(today.getTime() - 1 * 86400000), type: 'income', amount: 1800000, description: 'Consulting: Arusha Safari Hub (invoice unpaid)', cat: 'Consulting', acct: 'main', method: 'bank_transfer', status: 'pending' });
  return booked.sort((a, b) => a.date - b.date);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected. Wiping users and tenant data...');
  for (const col of await mongoose.connection.db.listCollections().toArray()) {
    await mongoose.connection.db.collection(col.name).deleteMany({});
  }

  const created = [];
  for (const p of PEOPLE) {
    created.push(await User.create({ email: p.email, name: p.name, password: PASSWORD, organizations: [], isActive: true }));
  }
  const [helen, chibobo, ayman] = created;

  const org = await Organization.create({ name: COMPANY, baseCurrency: 'TZS', createdBy: helen._id });
  const now = new Date();
  for (let i = 0; i < created.length; i++) {
    created[i].organizations = [{ organizationId: org._id, role: PEOPLE[i].role, joinedAt: now }];
    created[i].activeOrganizationId = org._id;
    await created[i].save();
  }
  const organizationId = org._id;

  const cats = {};
  for (const [name, type] of CATEGORIES) cats[name] = await Category.create({ name, type, organizationId, createdBy: helen._id });

  const accts = {};
  for (const a of ACCOUNTS) {
    accts[a.key] = await Account.create({
      organizationId, createdBy: helen._id, name: a.name, accountNumber: a.accountNumber, type: a.type,
      currency: 'TZS', status: 'active', openingBalance: toMinor(a.opening), currentBalance: toMinor(a.opening),
    });
  }

  const today = new Date();
  const txs = buildTransactions(today);
  // Bookkeeping is split across the team, as it would be in real life.
  const recorders = [helen, chibobo, ayman];
  let n = 0;
  for (const t of txs) {
    const who = recorders[n++ % recorders.length];
    const actor = { organizationId: String(organizationId), userId: String(who._id) };
    await ledgerService.create(actor, {
      type: t.type,
      amount: toMinor(t.amount),
      description: t.description,
      transactionDate: t.date,
      status: t.status || 'completed',
      paymentMethod: t.method,
      reference: t.ref,
      ...(t.type === 'transfer'
        ? { fromAccountId: String(accts[t.from]._id), toAccountId: String(accts[t.to]._id) }
        : { accountId: String(accts[t.acct]._id), categoryId: String(cats[t.cat]._id) }),
    });
  }

  // Monthly budgets for the current month.
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0, 23, 59, 59));
  for (const [name, amount] of [['Salaries', 6400000], ['Office Rent', 1800000], ['Internet & Hosting', 700000],
    ['Software Subscriptions', 500000], ['Marketing', 600000], ['Transport', 300000], ['Meals & Entertainment', 250000]]) {
    await Budget.create({
      organizationId, createdBy: chibobo._id, categoryId: cats[name]._id, amount: toMinor(amount),
      period: 'monthly', alertThreshold: 80, startDate: start, endDate: end, isActive: true,
    });
  }

  // Expense claims moving through the approval workflow (unpaid, so no ledger effect).
  await Expense.create([
    { organizationId, createdBy: ayman._id, categoryId: cats['Transport']._id, amount: toMinor(85000), description: 'Taxi to Kilimo Bora site visit', status: 'pending' },
    { organizationId, createdBy: ayman._id, categoryId: cats['Meals & Entertainment']._id, amount: toMinor(120000), description: 'Lunch with Uhuru Microfinance team', status: 'pending' },
    { organizationId, createdBy: chibobo._id, categoryId: cats['Equipment']._id, amount: toMinor(650000), description: 'External monitors for the dev room', status: 'approved', reviewedBy: helen._id, reviewedAt: now },
    { organizationId, createdBy: ayman._id, categoryId: cats['Marketing']._id, amount: toMinor(300000), description: 'Branded t-shirts for the team', status: 'rejected', reviewedBy: helen._id, reviewedAt: now, notes: 'Out of budget this month' },
  ]);

  console.log(`\nSeeded ${COMPANY}: ${txs.length} transactions, ${ACCOUNTS.length} accounts, ${CATEGORIES.length} categories.`);
  for (const a of ACCOUNTS) {
    const acc = await Account.findById(accts[a.key]._id);
    console.log(`  ${a.name}: TZS ${acc.toJSON().currentBalance.toLocaleString('en-US')}`);
  }
  console.log('\nUsers (all share the SEED_PASSWORD you supplied):');
  PEOPLE.forEach((p) => console.log(`  ${p.role.padEnd(8)} ${p.name.padEnd(16)} ${p.email}`));
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error('Seed failed:', e);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

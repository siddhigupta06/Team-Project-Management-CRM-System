// wipes the core collections and inserts demo data -> npm run seed
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from './logger.js';
import { User } from '../models/User.js';
import { Project, PROJECT_STATUS, PROJECT_PRIORITY } from '../models/Project.js';
import { Task, TASK_STATUS, TASK_PRIORITY } from '../models/Task.js';
import { Client, CLIENT_STATUS } from '../models/Client.js';
import { Interaction, INTERACTION_TYPE } from '../models/Interaction.js';
import { ROLES } from '../config/roles.js';

async function run() {
  await connectDB();
  logger.info('Seeding database...');

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Client.deleteMany({}),
    Interaction.deleteMany({}),
  ]);

  const pwd = env.seedPassword;

  // create one-by-one so the pre-save hook hashes each password
  const admin = await User.create({ name: 'Avery Admin', email: 'admin@teamcrm.dev', password: pwd, role: ROLES.ADMIN, title: 'Engineering Director' });
  const manager = await User.create({ name: 'Morgan Manager', email: 'manager@teamcrm.dev', password: pwd, role: ROLES.MANAGER, title: 'Project Manager' });
  const dev1 = await User.create({ name: 'Devin Developer', email: 'dev1@teamcrm.dev', password: pwd, role: ROLES.DEVELOPER, title: 'Frontend Engineer' });
  const dev2 = await User.create({ name: 'Riley Coder', email: 'dev2@teamcrm.dev', password: pwd, role: ROLES.DEVELOPER, title: 'Backend Engineer' });

  logger.info('Created 4 demo users (admin/manager/dev1/dev2)');

  // Clients
  const acme = await Client.create({
    name: 'John Carter', company: 'Acme Corp', email: 'john@acme.com', phone: '+1 555 0100',
    status: CLIENT_STATUS.CUSTOMER, dealValue: 50000, owner: manager._id,
    notes: 'Long-term enterprise customer.', tags: ['enterprise', 'priority'],
  });
  const globex = await Client.create({
    name: 'Lisa Wong', company: 'Globex', email: 'lisa@globex.com', phone: '+1 555 0111',
    status: CLIENT_STATUS.PROSPECT, dealValue: 25000, owner: manager._id, tags: ['saas'],
  });
  const initech = await Client.create({
    name: 'Peter Stone', company: 'Initech', email: 'peter@initech.com',
    status: CLIENT_STATUS.LEAD, dealValue: 12000, owner: admin._id,
  });

  await Interaction.create([
    { client: acme._id, type: INTERACTION_TYPE.MEETING, subject: 'Quarterly review', notes: 'Discussed renewal & upsell.', createdBy: manager._id, occurredAt: new Date(Date.now() - 6 * 864e5) },
    { client: acme._id, type: INTERACTION_TYPE.EMAIL, subject: 'Renewal proposal sent', notes: 'Sent the 2026 renewal proposal.', createdBy: manager._id, occurredAt: new Date(Date.now() - 2 * 864e5) },
    { client: globex._id, type: INTERACTION_TYPE.CALL, subject: 'Discovery call', notes: 'Interested in the analytics module.', createdBy: manager._id, occurredAt: new Date(Date.now() - 1 * 864e5) },
  ]);

  logger.info('Created 3 clients with interactions');

  // Projects
  const webApp = await Project.create({
    name: 'Acme Web Platform', key: 'AWP', description: 'Customer-facing web platform rebuild.',
    status: PROJECT_STATUS.ACTIVE, priority: PROJECT_PRIORITY.HIGH, owner: manager._id, client: acme._id,
    members: [
      { user: manager._id, role: 'lead' },
      { user: dev1._id, role: 'member' },
      { user: dev2._id, role: 'member' },
    ],
    startDate: new Date(Date.now() - 20 * 864e5), dueDate: new Date(Date.now() + 40 * 864e5),
  });

  const mobile = await Project.create({
    name: 'Globex Mobile App', key: 'GMA', description: 'Cross-platform mobile companion app.',
    status: PROJECT_STATUS.PLANNING, priority: PROJECT_PRIORITY.MEDIUM, owner: admin._id, client: globex._id,
    members: [
      { user: admin._id, role: 'lead' },
      { user: dev1._id, role: 'member' },
    ],
  });

  logger.info('Created 2 projects');

  // Tasks
  await Task.create([
    { title: 'Set up CI/CD pipeline', project: webApp._id, status: TASK_STATUS.COMPLETED, priority: TASK_PRIORITY.HIGH, assignee: dev2._id, createdBy: manager._id },
    { title: 'Design authentication flow', project: webApp._id, status: TASK_STATUS.IN_PROGRESS, priority: TASK_PRIORITY.HIGH, assignee: dev1._id, createdBy: manager._id, dueDate: new Date(Date.now() + 5 * 864e5) },
    { title: 'Build dashboard widgets', project: webApp._id, status: TASK_STATUS.BACKLOG, priority: TASK_PRIORITY.MEDIUM, assignee: dev1._id, createdBy: manager._id },
    { title: 'Write API integration tests', project: webApp._id, status: TASK_STATUS.BACKLOG, priority: TASK_PRIORITY.MEDIUM, assignee: dev2._id, createdBy: manager._id },
    { title: 'Project kickoff & scope', project: mobile._id, status: TASK_STATUS.IN_PROGRESS, priority: TASK_PRIORITY.URGENT, assignee: dev1._id, createdBy: admin._id, dueDate: new Date(Date.now() - 1 * 864e5) },
    { title: 'Choose tech stack', project: mobile._id, status: TASK_STATUS.BACKLOG, priority: TASK_PRIORITY.LOW, createdBy: admin._id },
  ]);

  logger.info('Created 6 tasks');

  logger.info('---------------------------------------------');
  logger.info('Seed complete. Demo login credentials:');
  logger.info(`  Admin     -> admin@teamcrm.dev   / ${pwd}`);
  logger.info(`  Manager   -> manager@teamcrm.dev / ${pwd}`);
  logger.info(`  Developer -> dev1@teamcrm.dev    / ${pwd}`);
  logger.info(`  Developer -> dev2@teamcrm.dev    / ${pwd}`);
  logger.info('---------------------------------------------');

  await disconnectDB();
  await mongoose.connection.close();
  process.exit(0);
}

run().catch(async (err) => {
  logger.error('Seed failed', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});

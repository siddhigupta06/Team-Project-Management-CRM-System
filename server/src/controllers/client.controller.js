import { Client } from '../models/Client.js';
import { Interaction } from '../models/Interaction.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/ApiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { ROLES } from '../config/roles.js';
import { logActivity } from '../services/activity.service.js';

// admins see every client, managers see their own
function clientVisibility(user) {
  if (user.role === ROLES.ADMIN) return {};
  return { owner: user._id };
}

function assertCanManageClient(client, user) {
  if (user.role === ROLES.ADMIN) return;
  if (String(client.owner) === String(user._id)) return;
  throw ApiError.forbidden('You do not have permission to manage this client');
}

export const listClients = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = { ...clientVisibility(req.user) };

  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.$text = { $search: req.query.search };

  const [clients, total] = await Promise.all([
    Client.find(filter).populate('owner', 'name email avatarColor').sort(sort).skip(skip).limit(limit).lean(),
    Client.countDocuments(filter),
  ]);

  return sendSuccess(res, { data: clients, meta: buildPaginationMeta({ total, page, limit }) });
});

export const createClient = asyncHandler(async (req, res) => {
  const payload = { ...req.body, owner: req.user._id };
  const client = await Client.create(payload);

  await logActivity({
    actor: req.user._id,
    action: 'client.created',
    entity: { kind: 'client', id: client._id, label: client.name },
  });

  return sendSuccess(res, { statusCode: 201, message: 'Client created', data: client });
});

export const getClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id).populate('owner', 'name email avatarColor');
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  const interactions = await Interaction.find({ client: client._id })
    .populate('createdBy', 'name email avatarColor')
    .sort('-occurredAt');

  return sendSuccess(res, { data: { client, interactions } });
});

export const updateClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  const prevStatus = client.status;
  const fields = ['name', 'company', 'email', 'phone', 'status', 'dealValue', 'notes', 'tags'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) client[f] = req.body[f];
  });
  await client.save();

  await logActivity({
    actor: req.user._id,
    action: prevStatus !== client.status ? 'client.status_changed' : 'client.updated',
    entity: { kind: 'client', id: client._id, label: client.name },
    meta: prevStatus !== client.status ? { from: prevStatus, to: client.status } : {},
  });

  return sendSuccess(res, { message: 'Client updated', data: client });
});

export const deleteClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  await Interaction.deleteMany({ client: client._id });
  await client.deleteOne();

  await logActivity({
    actor: req.user._id,
    action: 'client.deleted',
    entity: { kind: 'client', id: client._id, label: client.name },
  });

  return sendSuccess(res, { message: 'Client and its interactions deleted' });
});

export const listInteractions = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id).select('owner');
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  const interactions = await Interaction.find({ client: client._id })
    .populate('createdBy', 'name email avatarColor')
    .sort('-occurredAt');

  return sendSuccess(res, { data: interactions });
});

export const addInteraction = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  const { type, subject, notes, occurredAt } = req.body;
  const interaction = await Interaction.create({
    client: client._id,
    type,
    subject,
    notes,
    occurredAt: occurredAt || new Date(),
    createdBy: req.user._id,
  });

  client.lastContactedAt = interaction.occurredAt;
  await client.save();

  await logActivity({
    actor: req.user._id,
    action: 'client.interaction_logged',
    entity: { kind: 'client', id: client._id, label: client.name },
    meta: { type },
  });

  const populated = await interaction.populate('createdBy', 'name email avatarColor');
  return sendSuccess(res, { statusCode: 201, message: 'Interaction logged', data: populated });
});

export const deleteInteraction = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id).select('owner');
  if (!client) throw ApiError.notFound('Client not found');
  assertCanManageClient(client, req.user);

  const interaction = await Interaction.findOneAndDelete({
    _id: req.params.interactionId,
    client: client._id,
  });
  if (!interaction) throw ApiError.notFound('Interaction not found');

  return sendSuccess(res, { message: 'Interaction deleted' });
});

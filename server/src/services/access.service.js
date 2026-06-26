import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../config/roles.js';

// handles raw ObjectId, id string, or populated doc
export const idOf = (ref) => {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  if (ref._id) return ref._id.toString();
  return ref.toString();
};

export const isOwner = (project, user) => idOf(project.owner) === idOf(user._id);

export const isMember = (project, user) =>
  isOwner(project, user) || project.members.some((m) => idOf(m.user) === idOf(user._id));

export function assertCanViewProject(project, user) {
  if (user.role === ROLES.ADMIN) return;
  if (isMember(project, user)) return;
  throw ApiError.forbidden('You do not have access to this project');
}

// edit project / manage members / delete
export function assertCanManageProject(project, user) {
  if (user.role === ROLES.ADMIN) return;
  if (isOwner(project, user)) return;
  const isLead = project.members.some((m) => idOf(m.user) === idOf(user._id) && m.role === 'lead');
  if (user.role === ROLES.MANAGER && isLead) return;
  throw ApiError.forbidden('You do not have permission to manage this project');
}

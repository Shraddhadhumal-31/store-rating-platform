export const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
  STORE_OWNER: 'STORE_OWNER',
});

export const ALL_ROLES = Object.freeze(Object.values(ROLES));

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: 'System Administrator',
  [ROLES.USER]: 'Normal User',
  [ROLES.STORE_OWNER]: 'Store Owner',
});

/**
 * Validates department list filters.
 */
export function validateDepartmentQuery(query) {
  const errors = [];
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const status = typeof query.status === 'string' ? query.status.trim() : 'all';

  if (search.length > 100) {
    errors.push({ field: 'search', message: 'search must be at most 100 characters.' });
  }
  if (!['all', 'active', 'pending'].includes(status)) {
    errors.push({ field: 'status', message: 'status must be all, active, or pending.' });
  }

  return { data: { search, status }, errors };
}

/**
 * Validates department creation payload.
 */
export function validateCreateDepartment(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const rooms = typeof body.rooms === 'string' ? body.rooms.trim() : '';
  const dailySlotCapacity = Number(body.dailySlotCapacity);
  const headDoctor = typeof body.headDoctor === 'string' ? body.headDoctor.trim() : '';

  if (name.length < 2 || name.length > 100) {
    errors.push({ field: 'name', message: 'Department name must be 2–100 characters.' });
  }
  if (rooms.length < 2 || rooms.length > 80) {
    errors.push({ field: 'rooms', message: 'Room allocation must be 2–80 characters.' });
  }
  if (!Number.isInteger(dailySlotCapacity) || dailySlotCapacity < 5 || dailySlotCapacity > 500) {
    errors.push({
      field: 'dailySlotCapacity',
      message: 'dailySlotCapacity must be an integer between 5 and 500.',
    });
  }
  if (headDoctor.length > 120) {
    errors.push({ field: 'headDoctor', message: 'headDoctor must be at most 120 characters.' });
  }

  return {
    data: {
      name,
      rooms,
      dailySlotCapacity,
      headDoctor: headDoctor || 'Pending assignment',
    },
    errors,
  };
}

/**
 * Validates department update payload.
 */
export function validateUpdateDepartment(body) {
  const errors = [];
  const rooms = typeof body.rooms === 'string' ? body.rooms.trim() : '';
  const dailySlotCapacity = Number(body.dailySlotCapacity);
  const active = body.active;

  if (rooms.length < 2 || rooms.length > 80) {
    errors.push({ field: 'rooms', message: 'Room allocation must be 2–80 characters.' });
  }
  if (!Number.isInteger(dailySlotCapacity) || dailySlotCapacity < 5 || dailySlotCapacity > 500) {
    errors.push({
      field: 'dailySlotCapacity',
      message: 'dailySlotCapacity must be an integer between 5 and 500.',
    });
  }
  if (typeof active !== 'boolean') {
    errors.push({ field: 'active', message: 'active must be a boolean.' });
  }

  return { data: { rooms, dailySlotCapacity, active }, errors };
}

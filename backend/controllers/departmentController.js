import { Department } from '../models/Department.js';

export async function listDepartments(req, res) {
  const activeOnly = req.query.activeOnly !== 'false';
  const filter = activeOnly ? { isActive: true } : {};

  const departments = await Department.find(filter)
    .select('name description isActive inCharge displayOrder createdAt updatedAt')
    .sort({ displayOrder: 1, name: 1 });

  res.status(200).json({ departments });
}

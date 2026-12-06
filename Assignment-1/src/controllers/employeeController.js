const Employee = require('../models/Employee');
const path = require('path');
const fs = require('fs');

// Fields that clients are allowed to change when updating an employee.
const EMPLOYEE_FIELDS = [
  'first_name',
  'last_name',
  'email',
  'position',
  'salary',
  'date_of_joining',
  'department',
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Standard response body for missing employees.
const employeeNotFound = {
  error: {
    code: 'EMPLOYEE_NOT_FOUND',
    message: 'Employee not found',
  },
};

// Build a query that restricts employee access to the current user.
function employeeQuery(userId, employeeId) {
  return {
    _id: employeeId,
    user: userId,
  };
}

// Return all employees owned by the authenticated user.
async function list(req, res, next) {
  try {
    const employees = await Employee.find({ user: req.user.id }).sort({
      created_at: -1,
    });

    res.status(200).json({ employees });
  } catch (err) {
    next(err);
  }
}

// Search is scoped to the authenticated owner and treats input as literal text.
async function search(req, res, next) {
  try {
    const query = { user: req.user.id };
    for (const field of ['department', 'position']) {
      if (req.query[field]) query[field] = { $regex: escapeRegex(req.query[field]), $options: 'i' };
    }
    const employees = await Employee.find(query).sort({ created_at: -1 });
    res.status(200).json({ employees });
  } catch (err) {
    next(err);
  }
}

// Create an employee and associate it with the authenticated user.
async function create(req, res, next) {
  try {
    const employee = await Employee.create({
      ...Object.fromEntries(EMPLOYEE_FIELDS.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])),
      profile_picture: req.file ? `/uploads/${req.file.filename}` : '',
      user: req.user.id,
    });

    req.log('info', `employee_created employee_id=${employee.id} owner_id=${req.user.id}`);
    res.status(201).json({ message: 'Employee created successfully', employee });
  } catch (err) {
    next(err);
  }
}

// Return one employee when it belongs to the authenticated user.
async function getById(req, res, next) {
  try {
    const employee = await Employee.findOne(
      employeeQuery(req.user.id, req.params.eid),
    );

    if (!employee) {
      return res.status(404).json(employeeNotFound);
    }

    res.status(200).json({ employee });
  } catch (err) {
    next(err);
  }
}

// Update only the permitted employee fields.
async function update(req, res, next) {
  try {
    const changes = Object.fromEntries(
      EMPLOYEE_FIELDS
        .filter((field) => req.body[field] !== undefined)
        .map((field) => [field, req.body[field]]),
    );
    if (req.file) changes.profile_picture = `/uploads/${req.file.filename}`;

    const employee = await Employee.findOneAndUpdate(
      employeeQuery(req.user.id, req.params.eid),
      changes,
      { new: true, runValidators: true },
    );

    if (!employee) {
      if (req.file) fs.unlink(path.join(__dirname, '..', '..', 'uploads', req.file.filename), () => {});
      return res.status(404).json(employeeNotFound);
    }

    req.log('info', `employee_updated employee_id=${employee.id} owner_id=${req.user.id}`);
    res.status(200).json({ message: 'Employee updated successfully', employee });
  } catch (err) {
    next(err);
  }
}

// Delete one employee owned by the authenticated user.
async function remove(req, res, next) {
  try {
    const employee = await Employee.findOneAndDelete(
      employeeQuery(req.user.id, req.query.eid),
    );

    if (!employee) {
      return res.status(404).json(employeeNotFound);
    }

    req.log('info', `employee_deleted employee_id=${employee.id} owner_id=${req.user.id}`);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, search, create, getById, update, remove };

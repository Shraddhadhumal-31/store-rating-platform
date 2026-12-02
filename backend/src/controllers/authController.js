import {
  signupNormalUser,
  loginUser,
  updateUserPassword,
} from '../services/authService.js';

export async function signup(req, res, next) {
  try {
    const result = await signupNormalUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  res.status(200).json({ user: req.user });
}

export async function updatePassword(req, res, next) {
  try {
    const result = await updateUserPassword({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  res.status(200).json({ message: 'Logged out successfully.' });
}

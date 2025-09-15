import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'kimi-secret-key';

export function verifyToken(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function generateToken(user) {
  return jwt.sign(
    { 
      userId: user.user_id, 
      email: user.email,
      name: user.name,
      department: user.department,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function decodeToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

export function requireAuth(handler) {
  return (req, res) => {
    verifyToken(req, res, () => {
      handler(req, res);
    });
  };
}

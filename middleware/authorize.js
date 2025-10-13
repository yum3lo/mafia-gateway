import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "supersecretkey";

export function authorize(req, res, next) {
  const publicPaths = [
    "/auth/register",
    "/auth/login",
    "/auth/validate",
    "/health",
  ];
  if (publicPaths.includes(req.path)) return next();

  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ status: "error", message: "Missing or invalid token" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    // delete req.headers["authorization"];
    next();
  } catch {
    return res
      .status(401)
      .json({ status: "error", message: "Invalid or expired token" });
  }
}

// BR-12: first step of the submit route.
export const receivedAt = (req, res, next) => {
  req.receivedAt = new Date();
  next();
};
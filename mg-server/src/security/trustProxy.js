const trustProxy = () => {
  if (process.env.NODE_ENV === "production") {
    return ["loopback", "linklocal", "uniquelocal"];
  }
  return ["loopback"];
};
const isPrivateIP = (ip) => {
  const privateRanges = [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^::1$/,
    /^fc00:/i,
    /^fe80:/i,
  ];
  return privateRanges.some((range) => range.test(ip));
};
module.exports = {
  trustProxy,
  isPrivateIP,
};

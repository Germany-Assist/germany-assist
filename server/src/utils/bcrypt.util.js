import bcrypt from "bcrypt";
const saltRounds = 10;

// Synchronous helpers remain for seed scripts and test fixtures. Request paths
// must use the async variants so bcrypt runs in libuv's thread pool instead of
// blocking the event loop.
function hashPassword(password) {
  const hash = bcrypt.hashSync(password, saltRounds);
  return hash;
}
function hashCompare(password, hash) {
  const result = bcrypt.compareSync(password, hash);
  return result;
}
async function hashPasswordAsync(password) {
  return bcrypt.hash(password, saltRounds);
}
async function hashCompareAsync(password, hash) {
  return bcrypt.compare(password, hash);
}
export default {
  hashPassword,
  hashCompare,
  hashPasswordAsync,
  hashCompareAsync,
};

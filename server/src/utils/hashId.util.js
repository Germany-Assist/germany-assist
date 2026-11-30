import Hashids from "hashids";
import { HASH_ID_SALT } from "../configs/serverConfig.js";
const hashids = new Hashids(HASH_ID_SALT);
const hashIdEncode = (id) => hashids.encode(id, 10);
const hashIdDecode = (id) => {
  try {
    return hashids.decode(id)[0];
  } catch {
    // Invalid hashes are treated as "not found" rather than a 500.
    return undefined;
  }
};
const hashIdUtil = { hashIdEncode, hashIdDecode };
export default hashIdUtil;

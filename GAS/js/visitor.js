import { getStoredId, getDeviceContext } from "./utils.js";

const VISITOR_KEY = "gas_visitor_id_v1";

export function getVisitor() {
  return {
    visitorId: getStoredId(VISITOR_KEY, "v_"),
    context: getDeviceContext()
  };
}

import { track } from "./tracker.js";
import { getCampaignParams, safeText } from "./utils.js";

export function initReferrals() {
  const referrer = document.referrer;
  let referrerHost = "";
  try { referrerHost = referrer ? new URL(referrer).hostname : ""; } catch {}
  const campaign = getCampaignParams();
  if (referrerHost || Object.keys(campaign).length) {
    track("traffic_attribution", {
      referrerHost: safeText(referrerHost, 180),
      isDirect: !referrerHost,
      campaign
    });
  }
}

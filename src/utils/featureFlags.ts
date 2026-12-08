const params = new URLSearchParams(window.location.search);

/** Shows the Emergency Unlock button on NFT cards: `?emergency_unlock=true`. */
export const isEmergencyUnlockEnabled = params.get("emergency_unlock") === "true";
